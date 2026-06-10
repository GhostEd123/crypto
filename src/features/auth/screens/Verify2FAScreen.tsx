import { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  SafeAreaView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch } from 'react-redux';
import CustomButton from '@/src/components/CustomButton';
import { setCredentials } from '@/src/store/authSlice';
import { useVerify2FAMutation } from '../auth_services/auth_service';

export default function Verify2FAScreen() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { challengeId, hint } = useLocalSearchParams<{ challengeId: string; hint?: string }>();

  const [code, setCode] = useState('');
  const [timer, setTimer] = useState(30);
  const inputRef = useRef<TextInput>(null);

  const [verify2FA, { isLoading }] = useVerify2FAMutation();

  useEffect(() => {
    const interval = setInterval(() => {
      setTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleBoxPress = () => inputRef.current?.focus();

  const handleContinue = async () => {
    if (code.length !== 6) return;
    try {
      const result = await verify2FA({ challengeId, code }).unwrap();
      const data = result.data as any;
      dispatch(
        setCredentials({
          token: data.accessToken ?? data.token,
          refreshToken: data.refreshToken,
          user: data.user,
        })
      );
      router.replace('/(tabs)/home');
    } catch (err: any) {
      Alert.alert(
        '2FA Failed',
        err?.data?.message || 'Invalid code. Please try again.'
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={20} color="#5a6572" />
            <Text style={styles.backButtonText}>2FA Verification</Text>
          </TouchableOpacity>

          <Text style={styles.title}>Enter your code</Text>
          <Text style={styles.subtitle}>
            Please type the code from your authenticator app
            {hint ? (
              <>
                {'\n'}
                <Text style={styles.hint}>{hint}</Text>
              </>
            ) : null}
          </Text>

          <View style={styles.otpContainer}>
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.otpBox,
                  code.length === index && styles.otpBoxActive,
                  code[index] !== undefined && styles.otpBoxFilled,
                ]}
                onPress={handleBoxPress}
                activeOpacity={1}
              >
                <Text style={styles.otpText}>{code[index] || ''}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TextInput
            ref={inputRef}
            style={styles.hiddenInput}
            keyboardType="number-pad"
            maxLength={6}
            value={code}
            onChangeText={setCode}
            autoFocus
          />

          <View style={styles.resendContainer}>
            <Text style={styles.resendText}>
              Resend code {timer > 0 ? `(${timer})` : ''}
            </Text>
            <TouchableOpacity disabled={timer > 0}>
              <Text style={[styles.resendLink, timer > 0 && styles.resendLinkDisabled]}>
                Resend Link
              </Text>
            </TouchableOpacity>
          </View>

          <CustomButton
            title="Continue"
            onPress={handleContinue}
            disabled={code.length !== 6 || isLoading}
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
    backgroundColor: '#121619',
  },
  scrollContent: {
    padding: 24,
    flexGrow: 1,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
  },
  backButtonText: {
    color: '#ffffff',
    fontSize: 16,
    marginLeft: 8,
    fontWeight: '500',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 14,
    color: '#8b95a1',
    lineHeight: 20,
    marginBottom: 40,
  },
  hint: {
    color: '#60d3a5',
    fontWeight: '600',
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  otpBox: {
    width: 50,
    height: 60,
    borderRadius: 12,
    backgroundColor: '#1a2228',
    borderWidth: 1,
    borderColor: '#2d3748',
    justifyContent: 'center',
    alignItems: 'center',
  },
  otpBoxActive: {
    borderColor: '#60d3a5',
  },
  otpBoxFilled: {
    borderColor: '#60d3a5',
    backgroundColor: '#1a2228',
  },
  otpText: {
    fontSize: 24,
    color: '#ffffff',
    fontWeight: 'bold',
  },
  hiddenInput: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
  resendContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  resendText: {
    color: '#8b95a1',
    fontSize: 14,
    marginBottom: 8,
  },
  resendLink: {
    color: '#60d3a5',
    fontSize: 14,
    fontWeight: '600',
  },
  resendLinkDisabled: {
    color: '#5a6572',
  },
});
