import CustomButton from "@/src/components/CustomButton";
import CustomTextInput from "@/src/components/CustomTextInput";
import { setCredentials } from "@/src/store/authSlice";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity
} from "react-native";
import { useDispatch } from "react-redux";
import { useRegisterCustomerMutation, useRequestOTPMutation } from "../auth_services/auth_service";
import { signupSchema } from "../validation";

export default function SignupMobileScreen() {
  const router = useRouter();
  const dispatch = useDispatch();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  const [register, { isLoading: isRegistering }] = useRegisterCustomerMutation();
  const [requestOTP, { isLoading: isRequestingOTP }] = useRequestOTPMutation();

  const isLoading = isRegistering || isRequestingOTP;

  const validation = signupSchema.safeParse({
    fullName: fullName || "New User",
    email: email || `${phone}@cryptoclass.test`,
    phone,
    password: password || "DefaultPass123!",
  });

  const isValid = validation.success;

  const handleSignup = async () => {
    if (!isValid) return;
    try {
      if (!phone) {
        Alert.alert("Error", "Please enter your mobile number");
        return;
      }

      const userEmail = email || `${phone}@cryptoclass.test`;

      const result = await register({
        fullName: fullName || "New User",
        email: userEmail,
        phone,
        password: password || "DefaultPass123!",
      }).unwrap();

      dispatch(
        setCredentials({
          token: result.data.accessToken ?? result.data.token,
          refreshToken: result.data.refreshToken,
          user: result.data.user,
        })
      );

      // Request OTP after successful registration
      try {
        await requestOTP({ email: userEmail }).unwrap();
        router.push({
          pathname: "/verify-otp",
          params: { email: userEmail }
        });
      } catch (otpErr: any) {
        console.error("OTP Request error:", otpErr);
        Alert.alert("Error", "Failed to send verification code. Please try again.");
      }
    } catch (err: any) {
      console.error("Registration error:", err);
      Alert.alert(
        "Registration Failed",
        err?.data?.message || "Something went wrong. Please try again.",
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={20} color="#5a6572" />
            <Text style={styles.backButtonText}>Sign Up</Text>
          </TouchableOpacity>

          <Text style={styles.title}>Register with mobile</Text>
          <Text style={styles.subtitle}>
            Please type your number, then we&apos;ll send a verification code for
            authentication.
          </Text>

          <CustomTextInput
            placeholder="Full Name (Optional)"
            value={fullName}
            onChangeText={setFullName}
            style={styles.input}
          />

          <CustomTextInput
            label="Mobile Number"
            placeholder="Enter your mobile"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
            style={styles.input}
          />

          <CustomTextInput
            label="Password"
            placeholder="Enter your password"
            isPassword
            value={password}
            onChangeText={setPassword}
            style={styles.input}
          />

          <CustomButton
            title="Send OTP"
            onPress={handleSignup}
            disabled={!isValid || isLoading}
          >
            {isLoading && (
              <ActivityIndicator color="#000000" style={{ marginRight: 8 }} />
            )}
          </CustomButton>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121619",
  },
  scrollContent: {
    padding: 24,
    flexGrow: 1,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 30,
  },
  backButtonText: {
    color: "#ffffff",
    fontSize: 16,
    marginLeft: 8,
    fontWeight: "500",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#ffffff",
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 14,
    color: "#8b95a1",
    lineHeight: 20,
    marginBottom: 40,
  },
  input: {
    marginBottom: 20,
  },
});
