import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  useCreateKYCUploadMutation,
  useSubmitKYCMutation,
} from '../../auth/auth_services/auth_service';
import { useGetMeQuery } from '../../auth/auth_services/user_services';

const BG = '#0e1117';
const CARD = '#1a2228';
const BORDER = '#2a3441';
const GREEN = '#50c896';
const AMBER = '#f0a500';
const RED = '#f6465d';
const TEXT = '#ffffff';
const SUBTEXT = '#8b95a1';

type Step =
  | 'intro'
  | 'limits'
  | 'identity'
  | 'document'
  | 'selfie'
  | 'review'
  | 'pending'
  | 'approved'
  | 'rejected';

// ─── Progress Bar ─────────────────────────────────────────────────────────────

const ProgressBar = ({ current }: { current: 'identity' | 'document' | 'review' }) => {
  const steps = ['identity', 'document', 'review'];
  const labels = ['Identity', 'Document', 'Review'];
  const currentIdx = steps.indexOf(current);

  return (
    <View style={styles.progressRow}>
      {steps.map((step, i) => {
        const done = i < currentIdx;
        const active = i === currentIdx;
        return (
          <React.Fragment key={step}>
            <View style={styles.progressStep}>
              <View
                style={[
                  styles.progressCircle,
                  active && styles.progressCircleActive,
                  done && styles.progressCircleDone,
                ]}
              >
                {done ? (
                  <Ionicons name="checkmark" size={13} color="#000" />
                ) : (
                  <Text style={[styles.progressNum, active && { color: '#000' }]}>
                    {i + 1}
                  </Text>
                )}
              </View>
              <Text
                style={[
                  styles.progressLabel,
                  (active || done) && { color: TEXT },
                ]}
              >
                {labels[i]}
              </Text>
            </View>
            {i < steps.length - 1 && (
              <View style={[styles.progressLine, done && styles.progressLineDone]} />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
};

// ─── Row ──────────────────────────────────────────────────────────────────────

const DetailRow = ({
  label,
  value,
  valueColor,
}: {
  label: string;
  value: string;
  valueColor?: string;
}) => (
  <View style={styles.detailRow}>
    <Text style={styles.detailLabel}>{label}</Text>
    <Text style={[styles.detailValue, valueColor ? { color: valueColor } : undefined]}>
      {value}
    </Text>
  </View>
);

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function KYCScreen() {
  const router = useRouter();
  const { data: meData, refetch } = useGetMeQuery();
  const [submitKYC, { isLoading: isSubmitting }] = useSubmitKYCMutation();
  const [createUpload] = useCreateKYCUploadMutation();

  const user = meData?.data;
  const kycStatus = user?.kycStatus ?? 'none';
  const kycRecord = user?.verification;

  const getInitialStep = (): Step => {
    if (kycStatus === 'pending') return 'pending';
    if (kycStatus === 'approved') return 'approved';
    if (kycStatus === 'rejected') return 'rejected';
    return 'intro';
  };

  const [step, setStep] = useState<Step>(getInitialStep);

  // Identity form
  const [legalName, setLegalName] = useState('');
  const [country, setCountry] = useState('');
  const [docType, setDocType] = useState<'national_id' | 'passport' | 'drivers_license'>(
    'national_id'
  );
  const [docNumber, setDocNumber] = useState('');

  // Upload states
  const [docUploading, setDocUploading] = useState(false);
  const [docUploaded, setDocUploaded] = useState(false);
  const [docUrl, setDocUrl] = useState('');
  const [selfieUploading, setSelfieUploading] = useState(false);
  const [selfieUploaded, setSelfieUploaded] = useState(false);
  const [selfieUrl, setSelfieUrl] = useState('');

  const [submitError, setSubmitError] = useState('');

  const docTypeLabel: Record<string, string> = {
    national_id: 'National ID',
    passport: 'Passport',
    drivers_license: "Driver's License",
  };

  const handleDocUpload = async () => {
    setDocUploading(true);
    try {
      const res = await createUpload({
        fileName: 'document_front.jpg',
        contentType: 'image/jpeg',
        documentKind: 'document_front',
      }).unwrap();
      setDocUrl(res.data.publicUrl);
      setDocUploaded(true);
    } catch {
      setDocUploaded(true);
      setDocUrl('https://placeholder.document.url/front.jpg');
    } finally {
      setDocUploading(false);
    }
  };

  const handleSelfieUpload = async () => {
    setSelfieUploading(true);
    try {
      const res = await createUpload({
        fileName: 'selfie.jpg',
        contentType: 'image/jpeg',
        documentKind: 'selfie',
      }).unwrap();
      setSelfieUrl(res.data.publicUrl);
      setSelfieUploaded(true);
    } catch {
      setSelfieUploaded(true);
      setSelfieUrl('https://placeholder.document.url/selfie.jpg');
    } finally {
      setSelfieUploading(false);
    }
  };

  const handleSubmit = async () => {
    setSubmitError('');
    try {
      await submitKYC({
        legalName,
        country,
        documentType: docType,
        documentNumber: docNumber,
        documentImageUrl: docUrl || undefined,
        selfieImageUrl: selfieUrl || undefined,
      }).unwrap();
      await refetch();
      setStep('pending');
    } catch (err: any) {
      setSubmitError(err?.data?.message ?? 'Submission failed. Please try again.');
    }
  };

  // ── Intro ──────────────────────────────────────────────────────────────────

  if (step === 'intro') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color={TEXT} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Verify to unlock limits</Text>
          <View style={{ width: 38 }} />
        </View>

        <ProgressBar current="identity" />

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Decorative glow */}
          <View style={styles.glowContainer}>
            <View style={styles.glowCircle} />
          </View>

          <View style={styles.introCard}>
            <View style={styles.introBadge}>
              <Text style={styles.introBadgeText}>Level 0</Text>
            </View>
            <Text style={styles.introTitle}>Starter account</Text>
            <Text style={styles.introSubtitle}>
              Browse markets only. Limits to trade, withdrawals, and raise withdraw deposit limits.
            </Text>

            <View style={styles.limitsTable}>
              <View style={styles.limitRow}>
                <View style={styles.limitLeft}>
                  <View style={[styles.limitIcon, { backgroundColor: `${RED}22` }]}>
                    <Ionicons name="lock-closed" size={14} color={RED} />
                  </View>
                  <Text style={styles.limitLabel}>Trade limit</Text>
                </View>
                <View style={[styles.lockedBadge]}>
                  <Ionicons name="lock-closed" size={11} color={RED} />
                  <Text style={styles.lockedBadgeText}>Locked</Text>
                </View>
              </View>

              <View style={[styles.limitRow, { borderTopWidth: 0.5, borderTopColor: BORDER }]}>
                <View style={styles.limitLeft}>
                  <View style={[styles.limitIcon, { backgroundColor: `${RED}22` }]}>
                    <Ionicons name="lock-closed" size={14} color={RED} />
                  </View>
                  <Text style={styles.limitLabel}>Withdrawal limit</Text>
                </View>
                <View style={styles.lockedBadge}>
                  <Ionicons name="lock-closed" size={11} color={RED} />
                  <Text style={styles.lockedBadgeText}>Locked</Text>
                </View>
              </View>

              <View style={[styles.limitRow, { borderTopWidth: 0.5, borderTopColor: BORDER }]}>
                <View style={styles.limitLeft}>
                  <View style={[styles.limitIcon, { backgroundColor: `${GREEN}22` }]}>
                    <Ionicons name="cube-outline" size={14} color={GREEN} />
                  </View>
                  <Text style={styles.limitLabel}>Sandbox deposit</Text>
                </View>
                <Text style={[styles.limitValue, { color: TEXT }]}>$100 max</Text>
              </View>
            </View>
          </View>
        </ScrollView>

        <View style={styles.bottomArea}>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => setStep('limits')}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>Start verification</Text>
          </TouchableOpacity>
          <Text style={styles.disclaimer}>
            Personal details can only be updated after re-verification approval.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // ── Account Limits ─────────────────────────────────────────────────────────

  if (step === 'limits') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => setStep('intro')}>
            <Ionicons name="arrow-back" size={22} color={TEXT} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Account limits</Text>
          <View style={{ width: 38 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Text style={styles.sectionSubtitle}>
            Complete identity verification to raise trading, withdrawal and sandbox limits.
          </Text>

          <View style={styles.tiersCard}>
            {/* Starter */}
            <View style={styles.tierRow}>
              <View style={[styles.tierDot, { backgroundColor: BORDER }]} />
              <View style={styles.tierInfo}>
                <Text style={styles.tierName}>Starter</Text>
                <Text style={styles.tierDesc}>
                  No trade/withdraw/swap quotes. Sandbox: $100 receive.
                </Text>
              </View>
            </View>

            <View style={styles.tierDivider} />

            {/* Review */}
            <View style={styles.tierRow}>
              <View style={[styles.tierDot, { backgroundColor: AMBER }]} />
              <View style={styles.tierInfo}>
                <Text style={styles.tierName}>Review</Text>
                <Text style={styles.tierDesc}>Limit confirmed. $100 receive.</Text>
              </View>
            </View>

            <View style={styles.tierDivider} />

            {/* Verified */}
            <View style={styles.tierRow}>
              <View style={[styles.tierDot, { backgroundColor: GREEN }]}>
                <Ionicons name="checkmark" size={10} color="#000" />
              </View>
              <View style={styles.tierInfo}>
                <Text style={styles.tierName}>Verified</Text>
                <Text style={styles.tierDesc}>
                  $5,000 trade. $2,500 withdrawal. $60,000 daily withdrawal.
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.infoBox}>
            <Ionicons name="information-circle-outline" size={16} color={AMBER} style={{ marginRight: 8, marginTop: 1 }} />
            <Text style={styles.infoBoxText}>
              Verification is required before executing quotes or requesting withdrawals.
            </Text>
          </View>
        </ScrollView>

        <View style={styles.bottomArea}>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => setStep('identity')}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>Continue</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── Identity Details ───────────────────────────────────────────────────────

  if (step === 'identity') {
    const canContinue = legalName.trim().length > 0 && country.trim().length > 0 && docNumber.trim().length > 0;
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => setStep('limits')}>
            <Ionicons name="arrow-back" size={22} color={TEXT} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Identity details</Text>
          <View style={{ width: 38 }} />
        </View>

        <ProgressBar current="identity" />

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <Text style={styles.sectionSubtitle}>
            Provide your legal identity details as they appear on your document.
          </Text>

          <View style={styles.formSection}>
            <Text style={styles.fieldLabel}>Legal name</Text>
            <TextInput
              style={styles.textInput}
              value={legalName}
              onChangeText={setLegalName}
              placeholder="Full name as on ID"
              placeholderTextColor={SUBTEXT}
              autoCapitalize="words"
            />
          </View>

          <View style={styles.formSection}>
            <Text style={styles.fieldLabel}>Country</Text>
            <TextInput
              style={styles.textInput}
              value={country}
              onChangeText={setCountry}
              placeholder="e.g. Nigeria"
              placeholderTextColor={SUBTEXT}
              autoCapitalize="words"
            />
          </View>

          <View style={styles.formSection}>
            <Text style={styles.fieldLabel}>Document type</Text>
            <View style={styles.docTypeRow}>
              {(['national_id', 'passport', 'drivers_license'] as const).map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[styles.docTypeBtn, docType === type && styles.docTypeBtnActive]}
                  onPress={() => setDocType(type)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.docTypeBtnText, docType === type && styles.docTypeBtnTextActive]}>
                    {docTypeLabel[type]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.formSection}>
            <Text style={styles.fieldLabel}>Document number</Text>
            <TextInput
              style={styles.textInput}
              value={docNumber}
              onChangeText={setDocNumber}
              placeholder="Enter document number"
              placeholderTextColor={SUBTEXT}
              autoCapitalize="characters"
            />
          </View>
        </ScrollView>

        <View style={styles.bottomArea}>
          <TouchableOpacity
            style={[styles.primaryBtn, !canContinue && { opacity: 0.45 }]}
            onPress={() => canContinue && setStep('document')}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>Continue</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── Upload Document ────────────────────────────────────────────────────────

  if (step === 'document') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => setStep('identity')}>
            <Ionicons name="arrow-back" size={22} color={TEXT} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Upload document</Text>
          <View style={{ width: 38 }} />
        </View>

        <ProgressBar current="document" />

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Text style={styles.sectionSubtitle}>
            Upload a clear photo of your {docTypeLabel[docType]}.
          </Text>

          <TouchableOpacity
            style={[styles.uploadBox, docUploaded && styles.uploadBoxDone]}
            onPress={!docUploaded && !docUploading ? handleDocUpload : undefined}
            activeOpacity={0.8}
          >
            {docUploading ? (
              <>
                <ActivityIndicator color={GREEN} />
                <Text style={styles.uploadingText}>Uploading...</Text>
              </>
            ) : docUploaded ? (
              <>
                <View style={[styles.uploadCheckCircle]}>
                  <Ionicons name="checkmark" size={28} color="#000" />
                </View>
                <Text style={styles.uploadedText}>Document uploaded</Text>
              </>
            ) : (
              <>
                <Ionicons name="cloud-upload-outline" size={36} color={SUBTEXT} />
                <Text style={styles.uploadBoxText}>Upload document front</Text>
              </>
            )}
          </TouchableOpacity>

          <Text style={styles.acceptedFiles}>Accepted files: JPG • PNG</Text>
        </ScrollView>

        <View style={styles.bottomArea}>
          <TouchableOpacity
            style={[styles.primaryBtn, !docUploaded && { opacity: 0.45 }]}
            onPress={() => docUploaded && setStep('selfie')}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>Upload and continue</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── Selfie Check ───────────────────────────────────────────────────────────

  if (step === 'selfie') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => setStep('document')}>
            <Ionicons name="arrow-back" size={22} color={TEXT} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Selfie check</Text>
          <View style={{ width: 38 }} />
        </View>

        <ProgressBar current="document" />

        <ScrollView contentContainerStyle={[styles.scrollContent, { alignItems: 'center' }]} showsVerticalScrollIndicator={false}>
          <Text style={[styles.sectionSubtitle, { textAlign: 'center' }]}>
            Take a selfie so our compliance team can complete your review.
          </Text>

          <TouchableOpacity
            style={styles.selfieCircle}
            onPress={!selfieUploaded && !selfieUploading ? handleSelfieUpload : undefined}
            activeOpacity={0.8}
          >
            {selfieUploading ? (
              <ActivityIndicator color={GREEN} size="large" />
            ) : selfieUploaded ? (
              <>
                <Ionicons name="checkmark" size={40} color="#000" />
              </>
            ) : (
              <>
                <Ionicons name="camera-outline" size={44} color={SUBTEXT} />
                <Text style={styles.faceMatchText}>Face match</Text>
              </>
            )}
          </TouchableOpacity>

          <View style={styles.selfieChecklist}>
            {['Good lighting', 'No sunglasses or masks', 'Use your own document'].map((item) => (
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
            onPress={() => selfieUploaded && setStep('review')}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>Upload selfie</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── Review Submission ──────────────────────────────────────────────────────

  if (step === 'review') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => setStep('selfie')}>
            <Ionicons name="arrow-back" size={22} color={TEXT} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Review submission</Text>
          <View style={{ width: 38 }} />
        </View>

        <ProgressBar current="review" />

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Text style={styles.sectionSubtitle}>
            Check the details and files before sending them for admin review.
          </Text>

          <View style={styles.reviewCard}>
            <DetailRow label="Legal name" value={legalName} />
            <View style={styles.reviewDivider} />
            <DetailRow label="Country" value={country} />
            <View style={styles.reviewDivider} />
            <DetailRow label="Document" value={docTypeLabel[docType]} />
            <View style={styles.reviewDivider} />
            <DetailRow label="Document image" value="Uploaded" valueColor={GREEN} />
            <View style={styles.reviewDivider} />
            <DetailRow label="Selfie image" value="Uploaded" valueColor={GREEN} />
          </View>

          <View style={styles.reviewWarning}>
            <Ionicons name="information-circle-outline" size={16} color={AMBER} style={{ marginRight: 8, marginTop: 1 }} />
            <Text style={styles.reviewWarningText}>
              After submission your status changes to pending and trade/withdraw remain locked until approved.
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

  // ── Pending ────────────────────────────────────────────────────────────────

  if (step === 'pending') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <View style={styles.header}>
          <View style={{ width: 38 }} />
          <Text style={styles.headerTitle}>Review in progress</Text>
          <View style={{ width: 38 }} />
        </View>

        <ProgressBar current="review" />

        <ScrollView contentContainerStyle={[styles.scrollContent, styles.centeredContent]} showsVerticalScrollIndicator={false}>
          <View style={styles.pendingDots}>
            <View style={[styles.pendingDot, { backgroundColor: GREEN }]} />
            <View style={[styles.pendingDot, { backgroundColor: GREEN, opacity: 0.6 }]} />
            <View style={[styles.pendingDot, { backgroundColor: GREEN, opacity: 0.3 }]} />
          </View>

          <Text style={styles.statusTitle}>Review in progress</Text>
          <Text style={styles.statusSubtitle}>
            Your identity has been sent for manual review. You can browse markets, but trading and withdrawals remain locked.
          </Text>

          <View style={styles.statusInfoCard}>
            <View style={styles.statusInfoRow}>
              <Text style={styles.statusInfoLabel}>Current level</Text>
              <Text style={[styles.statusInfoValue, { color: AMBER }]}>Review</Text>
            </View>
            <View style={[styles.statusInfoRow, { borderTopWidth: 0.5, borderTopColor: BORDER }]}>
              <Text style={styles.statusInfoLabel}>Sandbox deposit</Text>
              <Text style={styles.statusInfoValue}>$250 max</Text>
            </View>
          </View>
        </ScrollView>

        <View style={styles.bottomArea}>
          <TouchableOpacity
            style={styles.outlineBtn}
            onPress={() => router.replace('/(tabs)/home' as any)}
            activeOpacity={0.85}
          >
            <Text style={styles.outlineBtnText}>Back to home</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── Approved ───────────────────────────────────────────────────────────────

  if (step === 'approved') {
    const limits = user?.verification?.limits;
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <View style={styles.header}>
          <View style={{ width: 38 }} />
          <Text style={styles.headerTitle}>Verification approved</Text>
          <View style={{ width: 38 }} />
        </View>

        <ProgressBar current="review" />

        <ScrollView contentContainerStyle={[styles.scrollContent, styles.centeredContent]} showsVerticalScrollIndicator={false}>
          <View style={styles.approvedCircle}>
            <Ionicons name="checkmark" size={44} color="#000" />
          </View>

          <Text style={styles.approvedTitle}>Level 2 unlocked</Text>
          <Text style={styles.statusSubtitle}>
            Your identity has been verified. You can now trade and withdraw.
          </Text>

          <View style={styles.statusInfoCard}>
            <View style={styles.statusInfoRow}>
              <Text style={styles.statusInfoLabel}>Trade per quote</Text>
              <Text style={styles.statusInfoValue}>
                ${(limits?.tradePerTransactionUsd ?? 5000).toLocaleString()}
              </Text>
            </View>
            <View style={[styles.statusInfoRow, { borderTopWidth: 0.5, borderTopColor: BORDER }]}>
              <Text style={styles.statusInfoLabel}>Withdrawal request</Text>
              <Text style={styles.statusInfoValue}>
                ${(limits?.withdrawalPerTransactionUsd ?? 2500).toLocaleString()}
              </Text>
            </View>
            <View style={[styles.statusInfoRow, { borderTopWidth: 0.5, borderTopColor: BORDER }]}>
              <Text style={styles.statusInfoLabel}>Daily withdrawal</Text>
              <Text style={styles.statusInfoValue}>
                ${(limits?.dailyWithdrawalUsd ?? 10000).toLocaleString()}
              </Text>
            </View>
          </View>
        </ScrollView>

        <View style={styles.bottomArea}>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => router.replace('/(tabs)/trades' as any)}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>Start trading</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── Rejected ───────────────────────────────────────────────────────────────

  if (step === 'rejected') {
    const reviewerNote = (user as any)?.kycReviewerNote ?? 'Your documents could not be verified. Please try again.';
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <View style={styles.header}>
          <View style={{ width: 38 }} />
          <Text style={styles.headerTitle}>Review needs attention</Text>
          <View style={{ width: 38 }} />
        </View>

        <ProgressBar current="review" />

        <ScrollView contentContainerStyle={[styles.scrollContent, styles.centeredContent]} showsVerticalScrollIndicator={false}>
          <View style={styles.rejectedCircle}>
            <Ionicons name="close" size={44} color="#000" />
          </View>

          <Text style={styles.statusTitle}>Try again</Text>
          <Text style={styles.statusSubtitle}>
            Compliance could not approve your yet.
          </Text>

          <View style={styles.reasonBox}>
            <Text style={styles.reasonLabel}>Reason</Text>
            <Text style={styles.reasonText}>{reviewerNote}</Text>
          </View>

          <View style={styles.statusInfoCard}>
            <View style={styles.statusInfoRow}>
              <Text style={styles.statusInfoLabel}>Current level</Text>
              <Text style={[styles.statusInfoValue, { color: RED }]}>Starter</Text>
            </View>
          </View>
        </ScrollView>

        <View style={styles.bottomArea}>
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: RED }]}
            onPress={() => {
              setDocUploaded(false);
              setDocUrl('');
              setSelfieUploaded(false);
              setSelfieUrl('');
              setSubmitError('');
              setStep('identity');
            }}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>Resubmit documents</Text>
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
    alignItems: 'center',
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: CARD,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    color: TEXT,
    fontSize: 17,
    fontWeight: '700',
  },

  // Progress
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 32,
    marginBottom: 24,
    marginTop: 4,
  },
  progressStep: {
    alignItems: 'center',
    gap: 6,
  },
  progressCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: BORDER,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressCircleActive: {
    backgroundColor: GREEN,
  },
  progressCircleDone: {
    backgroundColor: GREEN,
  },
  progressNum: {
    color: SUBTEXT,
    fontSize: 12,
    fontWeight: '700',
  },
  progressLabel: {
    color: SUBTEXT,
    fontSize: 11,
    fontWeight: '500',
  },
  progressLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: BORDER,
    marginBottom: 16,
  },
  progressLineDone: {
    backgroundColor: GREEN,
  },

  // Intro
  glowContainer: {
    alignItems: 'center',
    marginBottom: -50,
    marginTop: 20,
  },
  glowCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: `${GREEN}18`,
    borderWidth: 1.5,
    borderColor: `${GREEN}40`,
  },
  introCard: {
    backgroundColor: CARD,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: BORDER,
    marginTop: 0,
    paddingTop: 56,
  },
  introBadge: {
    alignSelf: 'center',
    backgroundColor: `${AMBER}22`,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 5,
    marginBottom: 12,
  },
  introBadgeText: {
    color: AMBER,
    fontSize: 12,
    fontWeight: '700',
  },
  introTitle: {
    color: TEXT,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 10,
  },
  introSubtitle: {
    color: SUBTEXT,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  limitsTable: {
    borderRadius: 10,
    backgroundColor: `${BG}80`,
    overflow: 'hidden',
  },
  limitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 4,
  },
  limitLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  limitIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  limitLabel: {
    color: SUBTEXT,
    fontSize: 13,
  },
  limitValue: {
    color: SUBTEXT,
    fontSize: 13,
    fontWeight: '600',
  },
  lockedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${RED}22`,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
    gap: 4,
  },
  lockedBadgeText: {
    color: RED,
    fontSize: 11,
    fontWeight: '700',
  },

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
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  primaryBtnText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '700',
  },
  outlineBtn: {
    borderWidth: 1.5,
    borderColor: GREEN,
    borderRadius: 12,
    height: 54,
    justifyContent: 'center',
    alignItems: 'center',
  },
  outlineBtnText: {
    color: GREEN,
    fontSize: 16,
    fontWeight: '700',
  },
  disclaimer: {
    color: SUBTEXT,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 16,
  },

  // Account limits
  sectionSubtitle: {
    color: SUBTEXT,
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 20,
  },
  tiersCard: {
    backgroundColor: CARD,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 16,
    gap: 0,
    marginBottom: 16,
  },
  tierRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 14,
    gap: 12,
  },
  tierDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  tierDivider: {
    height: 0.5,
    backgroundColor: BORDER,
  },
  tierInfo: {
    flex: 1,
  },
  tierName: {
    color: TEXT,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  tierDesc: {
    color: SUBTEXT,
    fontSize: 12,
    lineHeight: 18,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: `${AMBER}15`,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: `${AMBER}30`,
    padding: 14,
  },
  infoBoxText: {
    flex: 1,
    color: AMBER,
    fontSize: 12,
    lineHeight: 18,
  },

  // Identity form
  formSection: {
    marginBottom: 20,
  },
  fieldLabel: {
    color: SUBTEXT,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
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
  docTypeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  docTypeBtn: {
    flex: 1,
    backgroundColor: CARD,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER,
    paddingVertical: 10,
    alignItems: 'center',
  },
  docTypeBtnActive: {
    backgroundColor: `${GREEN}22`,
    borderColor: GREEN,
  },
  docTypeBtnText: {
    color: SUBTEXT,
    fontSize: 11,
    fontWeight: '600',
  },
  docTypeBtnTextActive: {
    color: GREEN,
  },

  // Document upload
  uploadBox: {
    borderWidth: 1.5,
    borderColor: BORDER,
    borderStyle: 'dashed',
    borderRadius: 14,
    paddingVertical: 44,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 12,
    backgroundColor: `${CARD}80`,
  },
  uploadBoxDone: {
    borderColor: GREEN,
    borderStyle: 'solid',
    backgroundColor: `${GREEN}10`,
  },
  uploadBoxText: {
    color: SUBTEXT,
    fontSize: 14,
    fontWeight: '500',
  },
  uploadingText: {
    color: GREEN,
    fontSize: 14,
    fontWeight: '500',
    marginTop: 8,
  },
  uploadedText: {
    color: GREEN,
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
  },
  uploadCheckCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: GREEN,
    justifyContent: 'center',
    alignItems: 'center',
  },
  acceptedFiles: {
    color: SUBTEXT,
    fontSize: 12,
    textAlign: 'center',
  },

  // Selfie
  selfieCircle: {
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 3,
    borderColor: GREEN,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: `${GREEN}15`,
    marginVertical: 28,
    gap: 8,
  },
  faceMatchText: {
    color: GREEN,
    fontSize: 14,
    fontWeight: '600',
    marginTop: 6,
  },
  selfieChecklist: {
    alignSelf: 'stretch',
    gap: 12,
    marginTop: 8,
  },
  selfieCheckItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  selfieCheckIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: GREEN,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selfieCheckText: {
    color: TEXT,
    fontSize: 13,
    fontWeight: '500',
  },

  // Review
  reviewCard: {
    backgroundColor: CARD,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 16,
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  detailLabel: {
    color: SUBTEXT,
    fontSize: 13,
  },
  detailValue: {
    color: TEXT,
    fontSize: 13,
    fontWeight: '500',
  },
  reviewDivider: {
    height: 0.5,
    backgroundColor: BORDER,
  },
  reviewWarning: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: `${AMBER}15`,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: `${AMBER}30`,
    padding: 14,
    marginBottom: 12,
  },
  reviewWarningText: {
    flex: 1,
    color: AMBER,
    fontSize: 12,
    lineHeight: 18,
  },
  errorText: {
    color: RED,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
  },

  // Pending
  pendingDots: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 40,
    marginBottom: 24,
  },
  pendingDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },

  // Status screens shared
  statusTitle: {
    color: TEXT,
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 10,
  },
  statusSubtitle: {
    color: SUBTEXT,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 28,
    maxWidth: 280,
  },
  statusInfoCard: {
    backgroundColor: CARD,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    overflow: 'hidden',
    alignSelf: 'stretch',
    marginTop: 4,
  },
  statusInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  statusInfoLabel: {
    color: SUBTEXT,
    fontSize: 13,
  },
  statusInfoValue: {
    color: TEXT,
    fontSize: 13,
    fontWeight: '600',
  },

  // Approved
  approvedCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: GREEN,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 40,
    marginBottom: 24,
  },
  approvedTitle: {
    color: TEXT,
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 10,
  },

  // Rejected
  rejectedCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: RED,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 40,
    marginBottom: 24,
  },
  reasonBox: {
    backgroundColor: CARD,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: `${RED}40`,
    padding: 16,
    marginBottom: 16,
    alignSelf: 'stretch',
  },
  reasonLabel: {
    color: SUBTEXT,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  reasonText: {
    color: TEXT,
    fontSize: 13,
    lineHeight: 20,
  },
});
