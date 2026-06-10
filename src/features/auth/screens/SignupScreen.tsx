import CustomButton from "@/src/components/CustomButton";
import CustomTextInput from "@/src/components/CustomTextInput";
import AuthTabs from "@/src/features/auth/components/AuthTabs";
import SocialButton from "@/src/features/auth/components/SocialButton";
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
  TouchableOpacity,
  View,
} from "react-native";
import { useDispatch } from "react-redux";
import {
  useRegisterCustomerMutation,
  useRequestOTPMutation,
} from "../auth_services/auth_service";
import { signupSchema } from "../validation";

export default function SignupScreen() {
  const router = useRouter();
  const dispatch = useDispatch();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  const [register, { isLoading: isRegistering }] = useRegisterCustomerMutation();
  const [requestOTP, { isLoading: isRequestingOTP }] = useRequestOTPMutation();

  const isLoading = isRegistering || isRequestingOTP;

  const isValid = signupSchema.safeParse({ fullName, email, phone, password }).success;

  const handleSignup = async () => {
    if (!isValid) return;

    try {
      const result = await register({ fullName, email, phone, password }).unwrap();

      dispatch(
        setCredentials({
          token: result.data.accessToken ?? result.data.token,
          refreshToken: result.data.refreshToken,
          user: result.data.user,
        })
      );

      try {
        await requestOTP({ email }).unwrap();
        router.push({ pathname: "/verify-otp", params: { email } });
      } catch (otpErr: any) {
        console.error("OTP Request error:", otpErr);
        Alert.alert("Error", "Failed to send verification code. Please try again.");
      }
    } catch (err: any) {
      console.error("Registration error:", err);
      Alert.alert(
        "Registration Failed",
        err?.data?.message || "Something went wrong. Please try again."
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
            style={styles.closeButton}
          >
            <Ionicons name="close" size={24} color="#5a6572" />
          </TouchableOpacity>

          <AuthTabs activeTab="signup" />

          <Text style={styles.title}>Sign up</Text>

          <CustomTextInput
            label="Full Name"
            placeholder="Full Name"
            value={fullName}
            onChangeText={setFullName}
          />

          <CustomTextInput
            label="Email"
            placeholder="Please enter email"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />

          <CustomTextInput
            label="Phone Number"
            placeholder="Phone Number (e.g. 08012345678)"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
          />

          <CustomTextInput
            label="Password"
            placeholder="Please enter password"
            isPassword
            value={password}
            onChangeText={setPassword}
          />

          <CustomButton
            title="Sign up"
            onPress={handleSignup}
            disabled={!isValid || isLoading}
            style={styles.mainButton}
          >
            {isLoading && (
              <ActivityIndicator color="#ffffff" style={{ marginRight: 8 }} />
            )}
          </CustomButton>

          <View style={styles.dividerContainer}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>Or login with</Text>
            <View style={styles.divider} />
          </View>

          <View style={styles.socialContainer}>
            <SocialButton provider="facebook" onPress={() => {}} />
            <SocialButton provider="google" onPress={() => {}} />
          </View>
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
  closeButton: {
    marginBottom: 20,
    alignSelf: "flex-start",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#ffffff",
    marginBottom: 30,
  },
  mainButton: {
    marginTop: 10,
    marginBottom: 30,
  },
  dividerContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 30,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: "#2d3748",
  },
  dividerText: {
    color: "#5a6572",
    paddingHorizontal: 16,
    fontSize: 12,
  },
  socialContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 40,
  },
});
