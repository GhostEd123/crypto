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
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';
import CustomButton from '@/src/components/CustomButton';
import { useSetup2FAMutation, useEnable2FAMutation, useGet2FAStatusQuery, useDisable2FAMutation } from '../auth_services/auth_service';

export default function Setup2FAScreen() {
  const router = useRouter();
  const [setupData, setSetupData] = useState<{ secret: string; otpauthUri: string } | null>(null);
  const [code, setCode] = useState('');
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const [setup2FA, { isLoading: isSettingUp }] = useSetup2FAMutation();
  const [enable2FA, { isLoading: isEnabling }] = useEnable2FAMutation();
  const { data: statusResponse, isLoading: isCheckingStatus, refetch } = useGet2FAStatusQuery();
  const [disable2FA, { isLoading: isDisabling }] = useDisable2FAMutation();

  const is2FAEnabled = statusResponse?.data?.twoFactorEnabled;

  const [isDisableModalVisible, setIsDisableModalVisible] = useState(false);
  const [disablePassword, setDisablePassword] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [disableRecoveryCode, setDisableRecoveryCode] = useState('');

  useEffect(() => {
    if (statusResponse && !is2FAEnabled && !setupData) {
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
    }
  }, [statusResponse, is2FAEnabled, setupData]);

  const handleCopySecret = () => {
    if (!setupData) return;
    Clipboard.setString(setupData.secret);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleEnable = async () => {
    if (code.length !== 6) return;
    try {
      const result = await enable2FA({ code }).unwrap();
      Alert.alert(
        '2FA Enabled',
        'Two-factor authentication has been enabled for your account.',
        [{ text: 'Done', onPress: () => router.replace({ pathname: '/recovery-codes', params: { codes: JSON.stringify(result.data.recoveryCodes) } }) }]
      );
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to enable 2FA. Please try again.');
    }
  };

  const handleDisable = async () => {
    if (!disablePassword) return;
    try {
      await disable2FA({
        password: disablePassword,
        code: disableCode || undefined,
        recoveryCode: disableRecoveryCode || undefined,
      }).unwrap();
      Alert.alert('Success', '2FA has been disabled.');
      setIsDisableModalVisible(false);
      setDisablePassword('');
      setDisableCode('');
      setDisableRecoveryCode('');
      refetch();
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to disable 2FA.');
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

          {isCheckingStatus ? (
            <ActivityIndicator color="#60d3a5" size="large" style={{ marginTop: 40 }} />
          ) : is2FAEnabled ? (
            <View style={styles.enabledContainer}>
              <Ionicons name="shield-checkmark" size={64} color="#60d3a5" style={{ marginBottom: 16 }} />
              <Text style={styles.enabledTitle}>2FA is Enabled</Text>
              <Text style={styles.enabledSubtitle}>
                Your account is currently protected with Two-Factor Authentication.
              </Text>
              <TouchableOpacity
                style={styles.disableBtn}
                onPress={() => setIsDisableModalVisible(true)}
              >
                <Text style={styles.disableBtnText}>Disable 2FA</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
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
            </>
          )}
        </ScrollView>

        <Modal visible={isDisableModalVisible} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Disable 2FA</Text>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Account Password</Text>
                <TextInput 
                  style={styles.input} 
                  value={disablePassword}
                  onChangeText={setDisablePassword}
                  secureTextEntry
                  placeholder="Enter password"
                  placeholderTextColor="#8b95a1"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Authenticator Code (optional)</Text>
                <TextInput 
                  style={styles.input} 
                  value={disableCode}
                  onChangeText={setDisableCode}
                  keyboardType="number-pad"
                  maxLength={6}
                  placeholder="6-digit code"
                  placeholderTextColor="#8b95a1"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Recovery Code (if no app access)</Text>
                <TextInput 
                  style={styles.input} 
                  value={disableRecoveryCode}
                  onChangeText={setDisableRecoveryCode}
                  placeholder="e.g. A1B2C-D3E4F"
                  placeholderTextColor="#8b95a1"
                  autoCapitalize="characters"
                />
              </View>
              
              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setIsDisableModalVisible(false)}>
                  <Text style={styles.modalCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modalDeleteBtn, { backgroundColor: '#f6465d' }]} onPress={handleDisable} disabled={isDisabling}>
                  {isDisabling ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={[styles.modalDeleteText, { color: '#fff' }]}>Disable</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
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
  enabledContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  enabledTitle: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
  },
  enabledSubtitle: {
    color: '#8b95a1',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 32,
  },
  disableBtn: {
    backgroundColor: '#f6465d',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  disableBtnText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#1a2228',
    borderRadius: 16,
    padding: 24,
    width: '100%',
  },
  modalTitle: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    color: '#8b95a1',
    fontSize: 14,
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#0f1418',
    color: '#ffffff',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  modalCancelBtn: {
    flex: 1,
    backgroundColor: '#0f1418',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalCancelText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },
  modalDeleteBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalDeleteText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
