import { useState, useEffect, useRef } from 'react';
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
  Clipboard,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';
import CustomButton from '@/src/components/CustomButton';
import { useSetup2FAMutation, useEnable2FAMutation } from '../auth_services/auth_service';

export default function Setup2FAScreen() {
  const router = useRouter();
  const [setupData, setSetupData] = useState<{ secret: string; otpauthUri: string } | null>(null);
  const [code, setCode] = useState('');
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const [setup2FA, { isLoading: isSettingUp }] = useSetup2FAMutation();
  const [enable2FA, { isLoading: isEnabling }] = useEnable2FAMutation();

  useEffect(() => {
    setup2FA()
      .unwrap()
      .then((result) => {
        setSetupData({
          secret: result.data.secret,
          otpauthUri: result.data.otpauthUri,
        });
      })
      .catch(() => {
        Alert.alert('Error', 'Failed to initialise 2FA setup. Please try again.', [
          { text: 'Go Back', onPress: () => router.back() },
        ]);
      });
  }, []);

  const handleCopySecret = () => {
    if (!setupData) return;
    Clipboard.setString(setupData.secret);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleEnable = async () => {
    if (code.length !== 6) return;
    try {
      await enable2FA({ code }).unwrap();
      Alert.alert(
        '2FA Enabled',
        'Two-factor authentication has been enabled for your account.',
        [{ text: 'Done', onPress: () => router.back() }]
      );
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to enable 2FA. Please try again.');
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
            <Text style={styles.backButtonText}>Set up 2FA</Text>
          </TouchableOpacity>

          <Text style={styles.title}>Secure your account</Text>
          <Text style={styles.subtitle}>
            Scan this code with Google Authenticator, 1Password, Authy, or any TOTP app.
          </Text>

          {isSettingUp || !setupData ? (
            <View style={styles.qrPlaceholder}>
              <ActivityIndicator color="#60d3a5" size="large" />
            </View>
          ) : (
            <View style={styles.qrWrapper}>
              <QRCode
                value={setupData.otpauthUri}
                size={180}
                backgroundColor="#ffffff"
                color="#000000"
              />
            </View>
          )}

          {setupData && (
            <>
              <Text style={styles.secretLabel}>Secret key</Text>
              <TouchableOpacity style={styles.secretRow} onPress={handleCopySecret} activeOpacity={0.7}>
                <Text style={styles.secretKey}>{setupData.secret}</Text>
                <Ionicons
                  name={copied ? 'checkmark' : 'copy-outline'}
                  size={18}
                  color={copied ? '#60d3a5' : '#5a6572'}
                />
              </TouchableOpacity>

              <Text style={styles.codeLabel}>Enter code from your app</Text>
              <View style={styles.otpContainer}>
                {[0, 1, 2, 3, 4, 5].map((index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.otpBox,
                      code.length === index && styles.otpBoxActive,
                      code[index] !== undefined && styles.otpBoxFilled,
                    ]}
                    onPress={() => inputRef.current?.focus()}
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
              />

              <CustomButton
                title="Enable 2FA"
                onPress={handleEnable}
                disabled={code.length !== 6 || isEnabling}
              >
                {isEnabling && (
                  <ActivityIndicator color="#000000" style={{ marginRight: 8 }} />
                )}
              </CustomButton>
            </>
          )}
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
    marginBottom: 32,
  },
  qrPlaceholder: {
    width: 212,
    height: 212,
    borderRadius: 16,
    backgroundColor: '#1a2228',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 28,
  },
  qrWrapper: {
    padding: 16,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    alignSelf: 'center',
    marginBottom: 28,
  },
  secretLabel: {
    color: '#5a6572',
    fontSize: 12,
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  secretRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1a2228',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 28,
  },
  secretKey: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 1,
    flex: 1,
    marginRight: 8,
  },
  codeLabel: {
    color: '#5a6572',
    fontSize: 12,
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 32,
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
});
