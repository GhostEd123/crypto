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
  cleanNigerianPhone,
  useLoginMutation,
} from "../auth_services/auth_service";
import { loginEmailSchema, loginPhoneSchema } from "../validation";

export default function LoginScreen() {
  const router = useRouter();
  const dispatch = useDispatch();
  const [loginMethod, setLoginMethod] = useState<"email" | "mobile">("email");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  const [login, { isLoading }] = useLoginMutation();

  const schema = loginMethod === "email" ? loginEmailSchema : loginPhoneSchema;
  const isValid = schema.safeParse({ identifier, password }).success;

  const handleLogin = async () => {
    if (!isValid) return;

    try {
      const cleanedIdentifier =
        loginMethod === "mobile"
          ? cleanNigerianPhone(identifier)
          : identifier;

      const result = await login({
        loginType: loginMethod === "email" ? "email" : "phone",
        identifier: cleanedIdentifier,
        password,
      }).unwrap();

      const data = result.data as any;

      if (data.requiresTwoFactor) {
        router.push({
          pathname: '/verify-2fa' as any,
          params: {
            challengeId: data.challengeId,
            hint: data.hint ?? '',
          },
        });
        return;
      }

      dispatch(
        setCredentials({
          token: data.accessToken ?? data.token,
          refreshToken: data.refreshToken,
          user: data.user,
        })
      );

      router.replace("/(tabs)/home");
    } catch (err: any) {
      console.error("Login error:", err);
      Alert.alert(
        "Login Failed",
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

          <AuthTabs activeTab="signin" />

          <Text style={styles.title}>Sign in</Text>

          <View style={styles.methodToggleContainer}>
            <Text style={styles.methodToggleText}>
              {loginMethod === "email" ? "Email" : "Mobile Number"}
            </Text>
            <TouchableOpacity
              onPress={() => {
                setIdentifier("");
                setLoginMethod(loginMethod === "email" ? "mobile" : "email");
              }}
            >
              <Text style={styles.methodToggleLink}>
                {loginMethod === "email"
                  ? "Sign in with mobile"
                  : "Sign in with email"}
              </Text>
            </TouchableOpacity>
          </View>

          <CustomTextInput
            placeholder={
              loginMethod === "email"
                ? "Enter your email"
                : "Enter your mobile number"
            }
            keyboardType={
              loginMethod === "email" ? "email-address" : "phone-pad"
            }
            autoCapitalize="none"
            value={identifier}
            onChangeText={setIdentifier}
          />

          <CustomTextInput
            label="Password"
            placeholder="Enter your password"
            isPassword
            value={password}
            onChangeText={setPassword}
          />

          <TouchableOpacity style={styles.forgotPassword}>
            <Text style={styles.forgotPasswordText}>Forgot password?</Text>
          </TouchableOpacity>

          <CustomButton
            title="Sign in"
            onPress={handleLogin}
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

          <View style={styles.fingerprintContainer}>
            <Ionicons name="finger-print" size={40} color="#60d3a5" />
            <Text style={styles.fingerprintText}>Use fingerprint instead?</Text>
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
  methodToggleContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  methodToggleText: {
    color: "#ffffff",
    fontSize: 12,
  },
  methodToggleLink: {
    color: "#60d3a5",
    fontSize: 12,
    fontWeight: "600",
  },
  forgotPassword: {
    alignSelf: "flex-start",
    marginBottom: 24,
  },
  forgotPasswordText: {
    color: "#60d3a5",
    fontSize: 14,
  },
  mainButton: {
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
  fingerprintContainer: {
    alignItems: "center",
    marginTop: "auto",
  },
  fingerprintText: {
    color: "#5a6572",
    fontSize: 12,
    marginTop: 8,
  },
});
