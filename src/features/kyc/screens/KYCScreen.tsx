import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  useCreateKYCUploadMutation,
  useSubmitKYCMutation,
} from "../../auth/auth_services/auth_service";
import { useGetMeQuery } from "../../auth/auth_services/user_services";

let ImagePicker: any = null;
try {
  ImagePicker = require("expo-image-picker");
} catch (e) {
  console.warn("expo-image-picker failed to load:", e);
}

const BG = "#0B0E11";
const CARD = "#182026";
const BORDER = "#2A3441";
const GREEN = "#00C087";
const AMBER = "#F0A500";
const RED = "#F6465D";
const TEXT = "#FFFFFF";
const SUBTEXT = "#848E9C";

type Step =
  | "intro"
  | "limits"
  | "identity"
  | "document"
  | "selfie"
  | "review"
  | "pending"
  | "approved"
  | "rejected";

// ─── Background Decorations ──────────────────────────────────────────────────

const BackgroundDecorations = () => (
  <>
    <View style={styles.bgCircleTopRight} />
    <View style={styles.bgCircleBottomLeft} />
  </>
);

// ─── Progress Bar ─────────────────────────────────────────────────────────────

const ProgressBar = ({ currentStep }: { currentStep: Step }) => {
  const getStepState = (stepIdx: number) => {
    if (currentStep === "intro" || currentStep === "limits") {
      return "inactive";
    }
    if (currentStep === "identity") {
      return stepIdx === 0 ? "active" : "inactive";
    }
    if (
      currentStep === "document" ||
      currentStep === "selfie" ||
      currentStep === "rejected"
    ) {
      return stepIdx <= 1 ? "active" : "inactive";
    }
    return "active";
  };

  const steps = ["Identity", "Document", "Review"];

  return (
    <View style={styles.progressRow}>
      {steps.map((label, i) => {
        const state = getStepState(i);
        const isActive = state === "active";

        let isLineActive = false;
        if (i === 0) {
          isLineActive =
            currentStep !== "intro" &&
            currentStep !== "limits" &&
            currentStep !== "identity";
        } else if (i === 1) {
          isLineActive =
            currentStep === "review" ||
            currentStep === "pending" ||
            currentStep === "approved";
        }

        return (
          <React.Fragment key={label}>
            <View style={styles.progressStep}>
              <View
                style={[
                  styles.progressCircle,
                  isActive
                    ? styles.progressCircleActive
                    : styles.progressCircleInactive,
                ]}
              >
                <Text
                  style={[
                    styles.progressNum,
                    isActive
                      ? styles.progressNumActive
                      : styles.progressNumInactive,
                  ]}
                >
                  {i + 1}
                </Text>
              </View>
              <Text
                style={[
                  styles.progressLabel,
                  isActive
                    ? styles.progressLabelActive
                    : styles.progressLabelInactive,
                ]}
              >
                {label}
              </Text>
            </View>
            {i < steps.length - 1 && (
              <View
                style={[
                  styles.progressLine,
                  isLineActive
                    ? styles.progressLineDone
                    : styles.progressLineInactive,
                ]}
              />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
};

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function KYCScreen() {
  const router = useRouter();
  const { data: meData, isLoading: isLoadingMe, refetch } = useGetMeQuery();
  const [submitKYC, { isLoading: isSubmitting }] = useSubmitKYCMutation();
  const [createUpload] = useCreateKYCUploadMutation();

  const user = meData?.data;
  const kycStatus = user?.kycStatus ?? "none";

  const getInitialStep = (): Step => {
    if (kycStatus === "pending") return "pending";
    if (kycStatus === "approved") return "approved";
    if (kycStatus === "rejected") return "rejected";
    return "intro";
  };

  const [step, setStep] = useState<Step>(getInitialStep);

  // Identity form inputs
  const [legalName, setLegalName] = useState("");
  const [country, setCountry] = useState("");
  const [docType, setDocType] = useState<
    "national_id" | "passport" | "drivers_license"
  >("national_id");
  const [docNumber, setDocNumber] = useState("");
  const [showDocTypePicker, setShowDocTypePicker] = useState(false);
  const [focusedInput, setFocusedInput] = useState<string | null>(null);

  // Local image file URIs for previewing selected files
  const [docLocalUri, setDocLocalUri] = useState("");
  const [backLocalUri, setBackLocalUri] = useState("");
  const [passportLocalUri, setPassportLocalUri] = useState("");
  const [selfieLocalUri, setSelfieLocalUri] = useState("");

  // Upload status and S3 URLs
  const [docUploading, setDocUploading] = useState(false);
  const [docUploaded, setDocUploaded] = useState(false);
  const [docUrl, setDocUrl] = useState("");

  const [backUploading, setBackUploading] = useState(false);
  const [backUploaded, setBackUploaded] = useState(false);
  const [backUrl, setBackUrl] = useState("");

  const [passportUploading, setPassportUploading] = useState(false);
  const [passportUploaded, setPassportUploaded] = useState(false);
  const [passportUrl, setPassportUrl] = useState("");

  const [selfieUploading, setSelfieUploading] = useState(false);
  const [selfieUploaded, setSelfieUploaded] = useState(false);
  const [selfieUrl, setSelfieUrl] = useState("");

  const [submitError, setSubmitError] = useState("");

  // Tabs for upload screen
  const [selectedUploadTab, setSelectedUploadTab] = useState<
    "front" | "back" | "passport"
  >("front");

  const docTypeLabel: Record<string, string> = {
    national_id: "National ID",
    passport: "Passport",
    drivers_license: "Driver's License",
  };

  // Sync state with kycStatus
  useEffect(() => {
    if (kycStatus === "pending") {
      setStep("pending");
    } else if (kycStatus === "approved") {
      setStep("approved");
    } else if (kycStatus === "rejected") {
      setStep((prev) => {
        if (
          prev === "intro" ||
          prev === "pending" ||
          prev === "approved" ||
          prev === "rejected"
        ) {
          return "rejected";
        }
        return prev;
      });
    } else if (kycStatus === "none" || !kycStatus) {
      setStep((prev) => {
        if (prev === "pending" || prev === "approved" || prev === "rejected") {
          return "intro";
        }
        return prev;
      });
    }
  }, [kycStatus]);

  // Adjust default tab when document type changes
  useEffect(() => {
    if (docType === "passport") {
      setSelectedUploadTab("passport");
    } else {
      setSelectedUploadTab("front");
    }
  }, [docType]);

  const handleUploadProcess = async (
    documentKind: "document_front" | "document_back" | "selfie",
    setUploading: (u: boolean) => void,
    setUploaded: (u: boolean) => void,
    setUrl: (url: string) => void,
    setLocalUriState: (uri: string) => void,
  ) => {
    try {
      let localUri = "";

      if (ImagePicker && ImagePicker.launchImageLibraryAsync) {
        try {
          // 1. Request Gallery Access Permissions
          const { status } =
            await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (status !== "granted") {
            Alert.alert(
              "Permission Denied",
              "Permission to access photo library is required!",
            );
            return;
          }

          // 2. Launch Image Picker
          const pickerResult = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            quality: 0.8,
          });

          if (
            pickerResult.canceled ||
            !pickerResult.assets ||
            pickerResult.assets.length === 0
          ) {
            return;
          }

          localUri = pickerResult.assets[0].uri;
        } catch (pickerErr) {
          console.warn(
            "Failed to pick image using native picker, falling back to simulation.",
            pickerErr,
          );
        }
      }

      // Fallback/Simulation if ImagePicker fails or is not available
      if (!localUri) {
        if (!ImagePicker) {
          console.log(
            "[KYC] ImagePicker native module not found. Simulating image selection.",
          );
          localUri = `https://picsum.photos/id/${Math.floor(Math.random() * 100) + 1}/400/400`;
        } else {
          // ImagePicker is available, but the user cancelled or another condition occurred
          return;
        }
      }

      setLocalUriState(localUri);
      setUploading(true);

      const fileName = localUri.split("/").pop() || `${documentKind}.jpg`;
      const contentType = "image/jpeg";

      // 3. Request Upload URL from server
      const uploadRes = await createUpload({
        fileName,
        contentType,
        documentKind,
      }).unwrap();

      // 4. Fetch the selected local file as a blob (needed for PUT or simulation)
      const fileResponse = await fetch(localUri);
      const fileBlob = await fileResponse.blob();

      // 5. Upload file directly based on provider/method returned by the server
      let uploadResponse;
      if (
        uploadRes.data.method === "POST" ||
        uploadRes.data.provider === "cloudinary"
      ) {
        const formData = new FormData();

        // Append all formFields returned by Cloudinary
        const formFields = (uploadRes.data as any).formFields;
        if (formFields) {
          Object.entries(formFields).forEach(([key, value]) => {
            formData.append(key, String(value));
          });
        }

        // Append file
        if (localUri.startsWith("http")) {
          // Simulated remote image
          formData.append("file", fileBlob);
        } else {
          // Real native file
          formData.append("file", {
            uri: localUri,
            name: fileName,
            type: contentType,
          } as any);
        }

        console.log(
          `[KYC] Uploading via POST/FormData to Cloudinary: ${uploadRes.data.uploadUrl}`,
        );
        uploadResponse = await fetch(uploadRes.data.uploadUrl, {
          method: "POST",
          headers: uploadRes.data.headers,
          body: formData,
        });
      } else {
        // Fallback to direct binary S3 PUT upload
        console.log(
          `[KYC] Uploading via PUT/Binary to S3: ${uploadRes.data.uploadUrl}`,
        );
        uploadResponse = await fetch(uploadRes.data.uploadUrl, {
          method: "PUT",
          headers: {
            ...uploadRes.data.headers,
            "Content-Type": contentType,
          },
          body: fileBlob,
        });
      }

      if (!uploadResponse.ok) {
        const errorText = await uploadResponse.text();
        console.error(`[KYC] Upload failed with response:`, errorText);
        throw new Error(`Upload failed with status ${uploadResponse.status}`);
      }

      setUrl(uploadRes.data.publicUrl);
      setUploaded(true);
    } catch (err: any) {
      console.error("[KYC] Upload error: ", err);
      Alert.alert("Upload Failed", "Failed to upload image. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    setSubmitError("");
    try {
      const activeDocUrl = docType === "passport" ? passportUrl : docUrl;

      await submitKYC({
        legalName,
        country,
        documentType: docType,
        documentNumber: docNumber,
        documentImageUrl: activeDocUrl || undefined,
        selfieImageUrl: selfieUrl || undefined,
      }).unwrap();

      await refetch();
      setStep("pending");
    } catch (err: any) {
      setSubmitError(
        err?.data?.message ?? "Submission failed. Please try again.",
      );
    }
  };

  const isFormValid =
    legalName.trim().length > 0 &&
    country.trim().length > 0 &&
    docNumber.trim().length > 0;

  const isUploadComplete =
    docType === "passport" ? passportUploaded : docUploaded;

  if (isLoadingMe) {
    return (
      <SafeAreaView style={[styles.container, styles.centeredContent]}>
        <ActivityIndicator size="large" color={GREEN} />
      </SafeAreaView>
    );
  }

  // ── 1. Intro Screen ──────────────────────────────────────────────────────────

  if (step === "intro") {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <BackgroundDecorations />
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
            activeOpacity={0.8}
          >
            <Ionicons name="chevron-back" size={20} color={TEXT} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Verify to unlock limits</Text>
          <View style={{ width: 38 }} />
        </View>
        <Text style={styles.progressBarText}>
          Complete identity verification from inside the app before high-value
          trading or withdrawals.
        </Text>
        <ProgressBar currentStep="intro" />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.introCard}>
            <View style={styles.introBadgeContainer}>
              <View style={styles.introBadge}>
                <Text style={styles.introBadgeText}>Level 0</Text>
              </View>
            </View>
            <Text style={styles.introTitle}>Starter account</Text>
            <Text style={styles.introSubtitle}>
              Browse markets now. Verify to trade, withdraw, and raise sandbox
              deposit limits.
            </Text>
          </View>

          <View style={styles.introLimitContainer}>
            <Text style={styles.limitLabel}>Trade limit</Text>
            <Text style={[styles.limitValue, { color: RED }]}>Locked</Text>
          </View>

          <View style={styles.introLimitContainer}>
            <Text style={styles.limitLabel}>Withdrawal limit</Text>
            <Text style={[styles.limitValue, { color: RED }]}>Locked</Text>
          </View>

          <View style={styles.introLimitContainer}>
            <Text style={styles.limitLabel}>Sandbox deposit</Text>
            <Text style={[styles.limitValue, { color: TEXT }]}>$100 max</Text>
          </View>
        </ScrollView>

        <View style={styles.bottomArea}>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => setStep("limits")}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>Start verification</Text>
          </TouchableOpacity>
          <Text style={styles.disclaimer}>
            You can continue browsing markets without verification.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // ── 2. Account Limits Screen ────────────────────────────────────────────────

  if (step === "limits") {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <BackgroundDecorations />
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => setStep("intro")}
            activeOpacity={0.8}
          >
            <Ionicons name="chevron-back" size={20} color={TEXT} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Account limits</Text>
          <View style={{ width: 38 }} />
        </View>

        <Text style={styles.limitsSubtitle}>
          Your verification level controls trade, withdrawal, and sandbox
          deposit access.
        </Text>

        <ProgressBar currentStep="limits" />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Starter */}
          <View style={styles.tierCard}>
            <View style={styles.tierRow}>
              <View style={styles.tierDotInactive}>
                <Text style={styles.tierDotText}>0</Text>
              </View>
              <View style={styles.tierInfo}>
                <Text style={styles.tierName}>Starter</Text>
                <Text style={styles.tierDesc}>
                  Trade locked · Withdraw locked · $100 deposit
                </Text>
              </View>
            </View>
          </View>

          {/* Review */}
          <View style={styles.tierCard}>
            <View style={styles.tierRow}>
              <View style={styles.tierDotInactive}>
                <Text style={styles.tierDotText}>1</Text>
              </View>
              <View style={styles.tierInfo}>
                <Text style={styles.tierName}>Review</Text>
                <Text style={styles.tierDesc}>
                  Documents submitted · $250 deposit
                </Text>
              </View>
            </View>
          </View>

          {/* Verified (Goal state highlighted) */}
          <View style={[styles.tierCard, styles.tierCardActive]}>
            <View style={styles.tierRow}>
              <View style={styles.tierDotActive}>
                <Text style={styles.tierDotTextActive}>2</Text>
              </View>
              <View style={styles.tierInfo}>
                <Text style={styles.tierName}>Verified</Text>
                <Text style={styles.tierDesc}>
                  $5,000 trade · $2,500 withdrawal
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.infoBox}>
            <Text style={styles.infoBoxText}>
              Verification is required before executing quotes or requesting
              withdrawals.
            </Text>
          </View>
        </ScrollView>

        <View style={styles.bottomArea}>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => setStep("identity")}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>Continue</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── 3. Identity Details Screen ──────────────────────────────────────────────

  if (step === "identity") {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <BackgroundDecorations />
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => setStep("limits")}
            activeOpacity={0.8}
          >
            <Ionicons name="chevron-back" size={20} color={TEXT} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Identity details</Text>
          <View style={{ width: 38 }} />
        </View>

        <Text style={styles.screenSubtitle}>
          Enter details exactly as they appear on your document.
        </Text>

        <ProgressBar currentStep="identity" />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.formSection}>
            <TextInput
              style={[
                styles.textInput,
                focusedInput === "legalName" && styles.textInputFocused,
              ]}
              value={legalName}
              onChangeText={setLegalName}
              placeholder="Legal name"
              placeholderTextColor={SUBTEXT}
              autoCapitalize="words"
              onFocus={() => setFocusedInput("legalName")}
              onBlur={() => setFocusedInput(null)}
            />
          </View>

          <View style={styles.formSection}>
            <TextInput
              style={[
                styles.textInput,
                focusedInput === "country" && styles.textInputFocused,
              ]}
              value={country}
              onChangeText={setCountry}
              placeholder="Country"
              placeholderTextColor={SUBTEXT}
              autoCapitalize="words"
              onFocus={() => setFocusedInput("country")}
              onBlur={() => setFocusedInput(null)}
            />
          </View>

          {/* Inline dropdown for Document type */}
          <View style={styles.formSection}>
            <TouchableOpacity
              style={[
                styles.textInputDropdown,
                showDocTypePicker && styles.textInputFocused,
              ]}
              onPress={() => setShowDocTypePicker((v) => !v)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.textInputDropdownText,
                  docType ? { color: TEXT } : { color: SUBTEXT },
                ]}
              >
                {docType ? docTypeLabel[docType] : "Document type"}
              </Text>
              <Ionicons
                name={showDocTypePicker ? "chevron-up" : "chevron-down"}
                size={18}
                color={SUBTEXT}
              />
            </TouchableOpacity>
            {showDocTypePicker && (
              <View style={styles.inlineDropdown}>
                {(["national_id", "passport", "drivers_license"] as const).map(
                  (type, idx, arr) => (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.inlineDropdownOption,
                        idx < arr.length - 1 && styles.inlineDropdownDivider,
                        docType === type && styles.inlineDropdownOptionActive,
                      ]}
                      onPress={() => {
                        setDocType(type);
                        setShowDocTypePicker(false);
                      }}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.inlineDropdownText,
                          docType === type && styles.inlineDropdownTextActive,
                        ]}
                      >
                        {docTypeLabel[type]}
                      </Text>
                      {docType === type && (
                        <Ionicons name="checkmark" size={18} color={GREEN} />
                      )}
                    </TouchableOpacity>
                  ),
                )}
              </View>
            )}
          </View>

          <View style={styles.formSection}>
            <TextInput
              style={[
                styles.textInput,
                focusedInput === "docNumber" && styles.textInputFocused,
              ]}
              value={docNumber}
              onChangeText={setDocNumber}
              placeholder="Document number"
              placeholderTextColor={SUBTEXT}
              autoCapitalize="characters"
              onFocus={() => setFocusedInput("docNumber")}
              onBlur={() => setFocusedInput(null)}
            />
          </View>

          <View style={styles.warningBox}>
            <Ionicons
              name="alert-circle-outline"
              size={18}
              color={AMBER}
              style={{ marginRight: 8, marginTop: 1 }}
            />
            <Text style={styles.warningBoxText}>
              Mismatched details can delay approval or require resubmission.
            </Text>
          </View>
        </ScrollView>

        <View style={styles.bottomArea}>
          <TouchableOpacity
            style={[styles.primaryBtn, !isFormValid && { opacity: 0.45 }]}
            onPress={() => setStep("document")}
            disabled={!isFormValid}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>Continue</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── 4. Upload Document Screen ───────────────────────────────────────────────

  if (step === "document") {
    const renderUploadContent = () => {
      if (selectedUploadTab === "front") {
        return (
          <TouchableOpacity
            style={[
              styles.uploadBox,
              docUploaded ? styles.uploadBoxDone : styles.uploadBoxActive,
            ]}
            onPress={() =>
              handleUploadProcess(
                "document_front",
                setDocUploading,
                setDocUploaded,
                setDocUrl,
                setDocLocalUri,
              )
            }
            activeOpacity={0.8}
          >
            {docUploading ? (
              <>
                <ActivityIndicator color={GREEN} />
                <Text style={styles.uploadingText}>Uploading...</Text>
              </>
            ) : docUploaded && docLocalUri ? (
              <View style={styles.uploadedContainer}>
                <Image
                  source={{ uri: docLocalUri }}
                  style={styles.uploadedImage}
                />
                <View style={styles.uploadedOverlay}>
                  <View style={styles.uploadCheckCircle}>
                    <Ionicons name="checkmark" size={24} color="#000" />
                  </View>
                  <Text style={styles.uploadedText}>
                    Document front uploaded
                  </Text>
                </View>
              </View>
            ) : (
              <>
                <View style={styles.uploadInnerCircle}>
                  <View style={styles.uploadInnerDot} />
                </View>
                <Text style={styles.uploadBoxText}>Upload document front</Text>
              </>
            )}
          </TouchableOpacity>
        );
      }

      if (selectedUploadTab === "back") {
        return (
          <TouchableOpacity
            style={[
              styles.uploadBox,
              backUploaded ? styles.uploadBoxDone : styles.uploadBoxActive,
            ]}
            onPress={() =>
              handleUploadProcess(
                "document_back",
                setBackUploading,
                setBackUploaded,
                setBackUrl,
                setBackLocalUri,
              )
            }
            activeOpacity={0.8}
          >
            {backUploading ? (
              <>
                <ActivityIndicator color={GREEN} />
                <Text style={styles.uploadingText}>Uploading...</Text>
              </>
            ) : backUploaded && backLocalUri ? (
              <View style={styles.uploadedContainer}>
                <Image
                  source={{ uri: backLocalUri }}
                  style={styles.uploadedImage}
                />
                <View style={styles.uploadedOverlay}>
                  <View style={styles.uploadCheckCircle}>
                    <Ionicons name="checkmark" size={24} color="#000" />
                  </View>
                  <Text style={styles.uploadedText}>
                    Document back uploaded
                  </Text>
                </View>
              </View>
            ) : (
              <>
                <View style={styles.uploadInnerCircle}>
                  <View style={styles.uploadInnerDot} />
                </View>
                <Text style={styles.uploadBoxText}>Upload document back</Text>
              </>
            )}
          </TouchableOpacity>
        );
      }

      if (selectedUploadTab === "passport") {
        return (
          <TouchableOpacity
            style={[
              styles.uploadBox,
              passportUploaded ? styles.uploadBoxDone : styles.uploadBoxActive,
            ]}
            onPress={() =>
              handleUploadProcess(
                "document_front", // passport maps to document_front in API
                setPassportUploading,
                setPassportUploaded,
                setPassportUrl,
                setPassportLocalUri,
              )
            }
            activeOpacity={0.8}
          >
            {passportUploading ? (
              <>
                <ActivityIndicator color={GREEN} />
                <Text style={styles.uploadingText}>Uploading...</Text>
              </>
            ) : passportUploaded && passportLocalUri ? (
              <View style={styles.uploadedContainer}>
                <Image
                  source={{ uri: passportLocalUri }}
                  style={styles.uploadedImage}
                />
                <View style={styles.uploadedOverlay}>
                  <View style={styles.uploadCheckCircle}>
                    <Ionicons name="checkmark" size={24} color="#000" />
                  </View>
                  <Text style={styles.uploadedText}>
                    Passport page uploaded
                  </Text>
                </View>
              </View>
            ) : (
              <>
                <View style={styles.uploadInnerCircle}>
                  <View style={styles.uploadInnerDot} />
                </View>
                <Text style={styles.uploadBoxText}>Upload passport page</Text>
              </>
            )}
          </TouchableOpacity>
        );
      }

      return null;
    };

    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <BackgroundDecorations />
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => setStep("identity")}
            activeOpacity={0.8}
          >
            <Ionicons name="chevron-back" size={20} color={TEXT} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Upload document</Text>
          <View style={{ width: 38 }} />
        </View>

        <Text style={styles.screenSubtitle}>
          Use a clear photo. All corners should be visible and text readable.
        </Text>

        <ProgressBar currentStep="document" />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Square upload tab selectors */}
          <View style={styles.uploadTabsRow}>
            {docType !== "passport" ? (
              <>
                <TouchableOpacity
                  style={[
                    styles.uploadTabCard,
                    selectedUploadTab === "front" && styles.uploadTabCardActive,
                  ]}
                  onPress={() => setSelectedUploadTab("front")}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.uploadTabCardCircle,
                      docUploaded
                        ? styles.uploadTabCardCircleUploaded
                        : selectedUploadTab === "front"
                          ? styles.uploadTabCardCircleActive
                          : styles.uploadTabCardCircleInactive,
                    ]}
                  />
                  <Text
                    style={[
                      styles.uploadTabCardText,
                      selectedUploadTab === "front" &&
                        styles.uploadTabCardTextActive,
                    ]}
                  >
                    Front required
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.uploadTabCard,
                    selectedUploadTab === "back" && styles.uploadTabCardActive,
                  ]}
                  onPress={() => setSelectedUploadTab("back")}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.uploadTabCardCircle,
                      backUploaded
                        ? styles.uploadTabCardCircleUploaded
                        : selectedUploadTab === "back"
                          ? styles.uploadTabCardCircleActive
                          : styles.uploadTabCardCircleInactive,
                    ]}
                  />
                  <Text
                    style={[
                      styles.uploadTabCardText,
                      selectedUploadTab === "back" &&
                        styles.uploadTabCardTextActive,
                    ]}
                  >
                    Back optional
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.uploadTabCard,
                    selectedUploadTab === "passport" &&
                      styles.uploadTabCardActive,
                  ]}
                  onPress={() => setSelectedUploadTab("passport")}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.uploadTabCardCircle,
                      passportUploaded
                        ? styles.uploadTabCardCircleUploaded
                        : selectedUploadTab === "passport"
                          ? styles.uploadTabCardCircleActive
                          : styles.uploadTabCardCircleInactive,
                    ]}
                  />
                  <Text
                    style={[
                      styles.uploadTabCardText,
                      selectedUploadTab === "passport" &&
                        styles.uploadTabCardTextActive,
                    ]}
                  >
                    Passport page
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity
                style={[
                  styles.uploadTabCard,
                  { flex: 1, height: 80 },
                  selectedUploadTab === "passport" &&
                    styles.uploadTabCardActive,
                ]}
                onPress={() => setSelectedUploadTab("passport")}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.uploadTabCardCircle,
                    passportUploaded
                      ? styles.uploadTabCardCircleUploaded
                      : selectedUploadTab === "passport"
                        ? styles.uploadTabCardCircleActive
                        : styles.uploadTabCardCircleInactive,
                  ]}
                />
                <Text
                  style={[
                    styles.uploadTabCardText,
                    selectedUploadTab === "passport" &&
                      styles.uploadTabCardTextActive,
                  ]}
                >
                  Passport page
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Active Upload Box */}
          {renderUploadContent()}

          <View style={styles.acceptedFilesRow}>
            <Text style={styles.acceptedFilesLabel}>Accepted files</Text>
            <Text style={styles.acceptedFilesValue}>JPG · PNG</Text>
          </View>
        </ScrollView>

        <View style={styles.bottomArea}>
          <TouchableOpacity
            style={[styles.primaryBtn, !isUploadComplete && { opacity: 0.45 }]}
            onPress={() => setStep("selfie")}
            disabled={!isUploadComplete}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>Upload and continue</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── 5. Selfie Check Screen ─────────────────────────────────────────────────

  if (step === "selfie") {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <BackgroundDecorations />
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => setStep("document")}
            activeOpacity={0.8}
          >
            <Ionicons name="chevron-back" size={20} color={TEXT} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Selfie check</Text>
          <View style={{ width: 38 }} />
        </View>

        <Text style={styles.screenSubtitle}>
          Take a clear selfie so compliance can compare your face with your
          document.
        </Text>

        <ProgressBar currentStep="document" />

        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { alignItems: "center" },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity
            style={styles.selfieOuterRing}
            onPress={() =>
              handleUploadProcess(
                "selfie",
                setSelfieUploading,
                setSelfieUploaded,
                setSelfieUrl,
                setSelfieLocalUri,
              )
            }
            activeOpacity={0.8}
          >
            {selfieUploaded && selfieLocalUri ? (
              <View style={styles.selfieImageContainer}>
                <Image
                  source={{ uri: selfieLocalUri }}
                  style={styles.selfieImage}
                />
                <View style={styles.selfieImageOverlay}>
                  <Ionicons name="checkmark-circle" size={48} color={GREEN} />
                </View>
              </View>
            ) : (
              <View style={styles.selfieInnerCircle}>
                {selfieUploading ? (
                  <ActivityIndicator color={GREEN} size="large" />
                ) : (
                  <Text style={styles.faceMatchText}>Face match</Text>
                )}
              </View>
            )}
          </TouchableOpacity>

          <View style={styles.selfieChecklist}>
            {[
              "Good lighting",
              "No sunglasses or masks",
              "Use your own document",
            ].map((item) => (
              <View key={item} style={styles.selfieCheckItem}>
                <View style={styles.selfieCheckIcon}>
                  <Ionicons name="checkmark" size={13} color="#000" />
                </View>
                <Text style={styles.selfieCheckText}>{item}</Text>
              </View>
            ))}
          </View>
        </ScrollView>

        <View style={styles.bottomArea}>
          <TouchableOpacity
            style={[styles.primaryBtn, !selfieUploaded && { opacity: 0.45 }]}
            onPress={() => setStep("review")}
            disabled={!selfieUploaded}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>Upload selfie</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── 6. Review Submission Screen ─────────────────────────────────────────────

  if (step === "review") {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <BackgroundDecorations />
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => setStep("selfie")}
            activeOpacity={0.8}
          >
            <Ionicons name="chevron-back" size={20} color={TEXT} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Review submission</Text>
          <View style={{ width: 38 }} />
        </View>

        <Text style={styles.screenSubtitle}>
          Check the details and files before sending them for admin review.
        </Text>

        <ProgressBar currentStep="review" />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Detailed summary fields */}
          <View style={styles.reviewRowCard}>
            <Text style={styles.reviewRowLabel}>Legal name</Text>
            <Text style={styles.reviewRowValue}>
              {legalName || "Ada Student"}
            </Text>
          </View>

          <View style={styles.reviewRowCard}>
            <Text style={styles.reviewRowLabel}>Country</Text>
            <Text style={styles.reviewRowValue}>{country || "Nigeria"}</Text>
          </View>

          <View style={styles.reviewRowCard}>
            <Text style={styles.reviewRowLabel}>Document</Text>
            <Text style={styles.reviewRowValue}>{docTypeLabel[docType]}</Text>
          </View>

          <View style={styles.reviewRowCard}>
            <Text style={styles.reviewRowLabel}>Document image</Text>
            <Text
              style={[
                styles.reviewRowValue,
                { color: TEXT, fontWeight: "700" },
              ]}
            >
              Uploaded
            </Text>
          </View>

          <View style={styles.reviewRowCard}>
            <Text style={styles.reviewRowLabel}>Selfie image</Text>
            <Text
              style={[
                styles.reviewRowValue,
                { color: TEXT, fontWeight: "700" },
              ]}
            >
              Uploaded
            </Text>
          </View>

          <View style={styles.reviewWarning}>
            <Text style={styles.reviewWarningText}>
              After submission your status changes to pending and trade/withdraw
              remain locked until approved.
            </Text>
          </View>

          {submitError ? (
            <Text style={styles.errorText}>{submitError}</Text>
          ) : null}
        </ScrollView>

        <View style={styles.bottomArea}>
          <TouchableOpacity
            style={[styles.primaryBtn, isSubmitting && { opacity: 0.7 }]}
            onPress={handleSubmit}
            disabled={isSubmitting}
            activeOpacity={0.85}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#000" />
            ) : (
              <Text style={styles.primaryBtnText}>Submit for review</Text>
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── 7. Review in progress (Pending) ──────────────────────────────────────────

  if (step === "pending") {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <BackgroundDecorations />
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.replace("/(tabs)/home" as any)}
            activeOpacity={0.8}
          >
            <Ionicons name="chevron-back" size={20} color={TEXT} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Review in progress</Text>
          <View style={{ width: 38 }} />
        </View>

        <Text style={styles.screenSubtitle}>
          Your identity submission has been sent for manual review.
        </Text>

        <ProgressBar currentStep="review" />

        <ScrollView
          contentContainerStyle={[styles.scrollContent, styles.centeredContent]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.pendingGraphicContainer}>
            <View style={styles.pendingOuterRing}>
              <View style={styles.pendingCircle}>
                <Text style={styles.pendingCircleText}>•••</Text>
              </View>
            </View>
          </View>

          <Text style={styles.statusTitle}>Pending review</Text>
          <Text style={styles.statusSubtitle}>
            You can browse markets while we review your documents. Trading and
            withdrawals stay locked.
          </Text>

          <View style={styles.statusInfoCard}>
            <View style={styles.statusInfoRow}>
              <Text style={styles.statusInfoLabel}>Current level</Text>
              <Text style={[styles.statusInfoValue, { color: TEXT }]}>
                Review
              </Text>
            </View>
            <View
              style={[
                styles.statusInfoRow,
                { borderTopWidth: 0.5, borderTopColor: BORDER },
              ]}
            >
              <Text style={styles.statusInfoLabel}>Sandbox deposit</Text>
              <Text style={[styles.statusInfoValue, { color: TEXT }]}>
                $250 max
              </Text>
            </View>
          </View>
        </ScrollView>

        <View style={styles.bottomArea}>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => router.replace("/(tabs)/home" as any)}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>Back to home</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── 8. Verification Approved ────────────────────────────────────────────────

  if (step === "approved") {
    const limits = user?.verification?.limits;
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <BackgroundDecorations />
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.replace("/(tabs)/home" as any)}
            activeOpacity={0.8}
          >
            <Ionicons name="chevron-back" size={20} color={TEXT} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Verification approved</Text>
          <View style={{ width: 38 }} />
        </View>

        <Text style={styles.screenSubtitle}>
          Your account limits have been upgraded.
        </Text>

        <ProgressBar currentStep="review" />

        <ScrollView
          contentContainerStyle={[styles.scrollContent, styles.centeredContent]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.approvedGraphicContainer}>
            <View style={styles.approvedOuterRing}>
              <View style={styles.approvedCircle}>
                <Ionicons name="checkmark" size={44} color="#000" />
              </View>
            </View>
          </View>

          <Text style={styles.approvedTitle}>Level 2 unlocked</Text>

          <View style={styles.statusInfoCard}>
            <View style={styles.statusInfoRow}>
              <Text style={styles.statusInfoLabel}>Trade per quote</Text>
              <Text style={[styles.statusInfoValue, { color: TEXT }]}>
                ${(limits?.tradePerTransactionUsd ?? 5000).toLocaleString()}
              </Text>
            </View>
            <View
              style={[
                styles.statusInfoRow,
                { borderTopWidth: 0.5, borderTopColor: BORDER },
              ]}
            >
              <Text style={styles.statusInfoLabel}>Withdrawal request</Text>
              <Text style={[styles.statusInfoValue, { color: TEXT }]}>
                $
                {(limits?.withdrawalPerTransactionUsd ?? 2500).toLocaleString()}
              </Text>
            </View>
            <View
              style={[
                styles.statusInfoRow,
                { borderTopWidth: 0.5, borderTopColor: BORDER },
              ]}
            >
              <Text style={styles.statusInfoLabel}>Daily withdrawal</Text>
              <Text style={[styles.statusInfoValue, { color: TEXT }]}>
                ${(limits?.dailyWithdrawalUsd ?? 10000).toLocaleString()}
              </Text>
            </View>
          </View>
        </ScrollView>

        <View style={styles.bottomArea}>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => router.replace("/(tabs)/trades" as any)}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>Start trading</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── 9. Verification Rejected (Review needs attention) ────────────────────────

  if (step === "rejected") {
    const reviewerNote =
      (user as any)?.kycReviewerNote ??
      "Document photo was blurry. Upload a clearer image with all corners visible.";
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <BackgroundDecorations />
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.replace("/(tabs)/home" as any)}
            activeOpacity={0.8}
          >
            <Ionicons name="chevron-back" size={20} color={TEXT} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Review needs attention</Text>
          <View style={{ width: 38 }} />
        </View>

        <Text style={styles.screenSubtitle}>
          Compliance could not approve your submission yet.
        </Text>

        <ProgressBar currentStep="rejected" />

        <ScrollView
          contentContainerStyle={[styles.scrollContent, styles.centeredContent]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.rejectedGraphicContainer}>
            <View style={styles.rejectedOuterRing}>
              <View style={styles.rejectedCircle}>
                <Text style={styles.rejectedCircleText}>!</Text>
              </View>
            </View>
          </View>

          <Text style={styles.statusTitle}>Try again</Text>

          <View style={styles.reasonBox}>
            <Text style={styles.reasonLabel}>Reason</Text>
            <Text style={styles.reasonText}>{reviewerNote}</Text>
          </View>

          <View style={styles.statusInfoCard}>
            <View style={styles.statusInfoRow}>
              <Text style={styles.statusInfoLabel}>Current level</Text>
              <Text style={[styles.statusInfoValue, { color: TEXT }]}>
                Starter
              </Text>
            </View>
          </View>
        </ScrollView>

        <View style={styles.bottomArea}>
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: RED }]}
            onPress={() => {
              setDocUploaded(false);
              setDocUrl("");
              setDocLocalUri("");
              setBackUploaded(false);
              setBackUrl("");
              setBackLocalUri("");
              setPassportUploaded(false);
              setPassportUrl("");
              setPassportLocalUri("");
              setSelfieUploaded(false);
              setSelfieUrl("");
              setSelfieLocalUri("");
              setSubmitError("");
              setStep("identity");
            }}
            activeOpacity={0.85}
          >
            <Text style={[styles.primaryBtnText, { color: TEXT }]}>
              Resubmit documents
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return null;
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 32,
  },
  centeredContent: {
    alignItems: "center",
  },

  bgCircleTopRight: {
    position: "absolute",
    top: -120,
    right: -120,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: "#13261f",
    opacity: 0.45,
    zIndex: -1,
  },
  bgCircleBottomLeft: {
    position: "absolute",
    bottom: -150,
    left: -150,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: "#13261f",
    opacity: 0.45,
    zIndex: -1,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: CARD,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    color: TEXT,
    fontSize: 17,
    fontWeight: "700",
  },

  progressBarText: {
    color: SUBTEXT,
    fontSize: 11,
    lineHeight: 16,
    paddingHorizontal: 32,
  },

  // Progress Bar
  progressRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 32,
    marginBottom: 24,
    marginTop: 4,
  },
  progressStep: {
    alignItems: "center",
    gap: 6,
  },
  progressCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  progressCircleActive: {
    backgroundColor: GREEN,
  },
  progressCircleInactive: {
    backgroundColor: BORDER,
  },
  progressNum: {
    fontSize: 12,
    fontWeight: "700",
  },
  progressNumActive: {
    color: "#000000",
  },
  progressNumInactive: {
    color: SUBTEXT,
  },
  progressLabel: {
    fontSize: 11,
    fontWeight: "500",
    marginTop: 6,
  },
  progressLabelActive: {
    color: TEXT,
  },
  progressLabelInactive: {
    color: SUBTEXT,
  },
  progressLine: {
    flex: 1,
    height: 1.5,
    marginBottom: 16,
  },
  progressLineDone: {
    backgroundColor: GREEN,
  },
  progressLineInactive: {
    backgroundColor: BORDER,
  },

  // Intro Screen
  introCard: {
    backgroundColor: CARD,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: BORDER,
    marginTop: 0,
    marginBottom: 12,
  },
  introBadgeContainer: {
    alignItems: "center",
    marginBottom: 12,
  },
  introBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(0, 192, 135, 0.12)",
    borderWidth: 1.5,
    borderColor: "rgba(0, 192, 135, 0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  introBadgeText: {
    color: GREEN,
    fontSize: 13,
    fontWeight: "700",
  },
  introTitle: {
    color: TEXT,
    fontSize: 22,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 10,
  },
  introSubtitle: {
    color: SUBTEXT,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 0,
  },
  introLimitContainer: {
    backgroundColor: CARD,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
    paddingVertical: 16,
    paddingHorizontal: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  limitLabel: {
    color: SUBTEXT,
    fontSize: 13,
  },
  limitValue: {
    fontSize: 13,
    fontWeight: "600",
  },

  // Account Limits Screen
  limitsSubtitle: {
    color: SUBTEXT,
    fontSize: 13,
    lineHeight: 20,
    paddingHorizontal: 32,
    marginBottom: 4,
  },
  screenSubtitle: {
    color: SUBTEXT,
    fontSize: 11,
    lineHeight: 16,
    paddingHorizontal: 32,
    marginBottom: 2,
  },
  tierCard: {
    backgroundColor: CARD,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  tierCardActive: {
    borderColor: GREEN,
    backgroundColor: "rgba(0, 192, 135, 0.08)",
  },
  tierRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: 14,
    gap: 12,
  },
  tierDotActive: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: GREEN,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 2,
  },
  tierDotInactive: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: BORDER,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 2,
  },
  tierDotText: {
    color: SUBTEXT,
    fontSize: 11,
    fontWeight: "700",
  },
  tierDotTextActive: {
    color: "#000000",
    fontSize: 11,
    fontWeight: "700",
  },
  tierInfo: {
    flex: 1,
  },
  tierName: {
    color: TEXT,
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 4,
  },
  tierDesc: {
    color: SUBTEXT,
    fontSize: 12,
    lineHeight: 18,
  },
  infoBox: {
    backgroundColor: CARD,
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
  },
  infoBoxText: {
    color: SUBTEXT,
    fontSize: 12,
    lineHeight: 18,
  },

  // Identity Form Screen
  formSection: {
    marginBottom: 20,
  },
  textInput: {
    backgroundColor: CARD,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER,
    color: TEXT,
    fontSize: 15,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  textInputFocused: {
    borderColor: "#00a2ff", // nice neon blue
  },
  textInputDropdown: {
    backgroundColor: CARD,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER,
    color: TEXT,
    fontSize: 15,
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  textInputDropdownText: {
    fontSize: 15,
  },
  warningBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "rgba(240, 165, 0, 0.08)",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(240, 165, 0, 0.3)",
    padding: 14,
    marginBottom: 12,
  },
  warningBoxText: {
    flex: 1,
    color: AMBER,
    fontSize: 12,
    lineHeight: 18,
  },

  // Inline dropdown for document type
  inlineDropdown: {
    backgroundColor: "#1C242C",
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 10,
    marginTop: 4,
    overflow: "hidden",
  },
  inlineDropdownOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  inlineDropdownDivider: {
    borderBottomWidth: 0.5,
    borderBottomColor: BORDER,
  },
  inlineDropdownOptionActive: {
    backgroundColor: "rgba(0, 192, 135, 0.06)",
  },
  inlineDropdownText: {
    color: SUBTEXT,
    fontSize: 14,
    fontWeight: "500",
  },
  inlineDropdownTextActive: {
    color: GREEN,
    fontWeight: "600",
  },

  // Upload Document Screen
  uploadTabsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 16,
  },
  uploadTabCard: {
    flex: 1,
    height: 80,
    backgroundColor: CARD,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: BORDER,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    gap: 8,
  },
  uploadTabCardActive: {
    borderColor: GREEN,
    backgroundColor: "rgba(0, 192, 135, 0.07)",
  },
  uploadTabCardCircle: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  uploadTabCardCircleActive: {
    backgroundColor: GREEN,
  },
  uploadTabCardCircleInactive: {
    backgroundColor: BORDER,
  },
  uploadTabCardCircleUploaded: {
    backgroundColor: GREEN,
  },
  uploadTabCardText: {
    color: SUBTEXT,
    fontSize: 11,
    fontWeight: "500",
    textAlign: "center",
  },
  uploadTabCardTextActive: {
    color: TEXT,
    fontWeight: "600",
  },

  uploadBox: {
    borderWidth: 1.5,
    borderRadius: 14,
    height: 200,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    marginBottom: 12,
  },
  uploadBoxActive: {
    borderColor: "#00a2ff", // nice neon blue border
    backgroundColor: "rgba(0, 162, 255, 0.03)",
  },
  uploadBoxDone: {
    borderColor: GREEN,
    backgroundColor: "rgba(0, 192, 135, 0.05)",
  },
  uploadBoxText: {
    color: SUBTEXT,
    fontSize: 14,
    fontWeight: "500",
  },
  uploadingText: {
    color: GREEN,
    fontSize: 14,
    fontWeight: "500",
    marginTop: 8,
  },
  uploadedText: {
    color: TEXT,
    fontSize: 13,
    fontWeight: "600",
  },
  uploadedContainer: {
    width: "100%",
    height: "100%",
    borderRadius: 12,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
  },
  uploadedImage: {
    width: "100%",
    height: "100%",
    position: "absolute",
  },
  uploadedOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  uploadCheckCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: GREEN,
    justifyContent: "center",
    alignItems: "center",
  },
  uploadInnerCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(0, 192, 135, 0.12)",
    justifyContent: "center",
    alignItems: "center",
  },
  uploadInnerDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: GREEN,
  },
  acceptedFilesRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: CARD,
    borderRadius: 10,
    padding: 14,
    marginTop: 4,
  },
  acceptedFilesLabel: {
    color: SUBTEXT,
    fontSize: 13,
  },
  acceptedFilesValue: {
    color: TEXT,
    fontSize: 13,
    fontWeight: "600",
  },

  // Bottom action areas
  bottomArea: {
    paddingHorizontal: 20,
    paddingBottom: 28,
    paddingTop: 12,
    borderTopWidth: 0.5,
    borderTopColor: BORDER,
    backgroundColor: BG,
  },
  primaryBtn: {
    backgroundColor: GREEN,
    borderRadius: 12,
    height: 54,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  primaryBtnText: {
    color: "#000000",
    fontSize: 16,
    fontWeight: "700",
  },
  disclaimer: {
    color: SUBTEXT,
    fontSize: 11,
    textAlign: "center",
    marginTop: 10,
    lineHeight: 16,
  },

  // Selfie Screen
  selfieOuterRing: {
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "rgba(0, 192, 135, 0.08)",
    justifyContent: "center",
    alignItems: "center",
    marginVertical: 40,
    borderWidth: 1.5,
    borderColor: "rgba(0, 192, 135, 0.15)",
  },
  selfieInnerCircle: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: "#13261f",
    justifyContent: "center",
    alignItems: "center",
  },
  faceMatchText: {
    color: GREEN,
    fontSize: 16,
    fontWeight: "700",
  },
  selfieImageContainer: {
    width: 160,
    height: 160,
    borderRadius: 80,
    overflow: "hidden",
  },
  selfieImage: {
    width: "100%",
    height: "100%",
  },
  selfieImageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.35)",
    justifyContent: "center",
    alignItems: "center",
  },
  selfieChecklist: {
    alignSelf: "stretch",
    gap: 0,
    marginTop: 8,
  },
  selfieCheckItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: CARD,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 10,
    gap: 12,
  },
  selfieCheckIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: GREEN,
    justifyContent: "center",
    alignItems: "center",
  },
  selfieCheckText: {
    color: TEXT,
    fontSize: 13,
    fontWeight: "500",
  },

  // Review Screen
  reviewRowCard: {
    backgroundColor: CARD,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    paddingHorizontal: 16,
    paddingVertical: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  reviewRowLabel: {
    color: SUBTEXT,
    fontSize: 13,
  },
  reviewRowValue: {
    color: TEXT,
    fontSize: 14,
    fontWeight: "600",
  },
  reviewWarning: {
    backgroundColor: CARD,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 16,
    marginTop: 6,
    marginBottom: 16,
  },
  reviewWarningText: {
    color: SUBTEXT,
    fontSize: 12,
    lineHeight: 18,
  },
  errorText: {
    color: RED,
    fontSize: 13,
    textAlign: "center",
    marginTop: 8,
  },

  // Graphic Containers
  pendingGraphicContainer: {
    alignItems: "center",
    marginVertical: 32,
  },
  pendingOuterRing: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: "rgba(240, 165, 0, 0.08)",
    justifyContent: "center",
    alignItems: "center",
  },
  pendingCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "rgba(240, 165, 0, 0.15)",
    borderWidth: 2,
    borderColor: "rgba(240, 165, 0, 0.38)",
    justifyContent: "center",
    alignItems: "center",
  },
  pendingCircleText: {
    color: AMBER,
    fontSize: 28,
    fontWeight: "bold",
    letterSpacing: 4,
  },
  approvedGraphicContainer: {
    alignItems: "center",
    marginVertical: 32,
  },
  approvedOuterRing: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: "rgba(0, 192, 135, 0.12)",
    justifyContent: "center",
    alignItems: "center",
  },
  approvedCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: GREEN,
    justifyContent: "center",
    alignItems: "center",
  },
  approvedTitle: {
    color: TEXT,
    fontSize: 28,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 16,
  },
  rejectedGraphicContainer: {
    alignItems: "center",
    marginVertical: 32,
  },
  rejectedOuterRing: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: "rgba(246, 70, 93, 0.08)",
    justifyContent: "center",
    alignItems: "center",
  },
  rejectedCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "rgba(246, 70, 93, 0.15)",
    borderWidth: 2,
    borderColor: "rgba(246, 70, 93, 0.38)",
    justifyContent: "center",
    alignItems: "center",
  },
  rejectedCircleText: {
    color: RED,
    fontSize: 44,
    fontWeight: "700",
  },

  // Status Screen styles
  statusTitle: {
    color: TEXT,
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 10,
  },
  statusSubtitle: {
    color: SUBTEXT,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 28,
    maxWidth: 280,
  },
  statusInfoCard: {
    backgroundColor: CARD,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    overflow: "hidden",
    alignSelf: "stretch",
    marginTop: 4,
  },
  statusInfoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  statusInfoLabel: {
    color: SUBTEXT,
    fontSize: 13,
  },
  statusInfoValue: {
    fontSize: 13,
    fontWeight: "600",
  },
  reasonBox: {
    backgroundColor: CARD,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(246, 70, 93, 0.4)",
    padding: 16,
    marginBottom: 16,
    alignSelf: "stretch",
  },
  reasonLabel: {
    color: SUBTEXT,
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  reasonText: {
    color: TEXT,
    fontSize: 13,
    lineHeight: 20,
  },
});
