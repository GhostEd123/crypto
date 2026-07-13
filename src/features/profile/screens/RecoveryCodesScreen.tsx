import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, Alert, Modal, TextInput, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRegenerateRecoveryCodesMutation } from '../../auth/auth_services/auth_service';

const BG = '#0B0E11';
const CARD = '#1a2228';
const TEXT = '#ffffff';
const SUBTEXT = '#8b95a1';

export default function RecoveryCodesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  
  // If codes were passed as JSON string, parse them, else show placeholders
  const passedCodes = params.codes ? JSON.parse(params.codes as string) : [];
  
  const [regenerateMutation, { isLoading: isRegenerating }] = useRegenerateRecoveryCodesMutation();
  const [isRegenerateModalVisible, setIsRegenerateModalVisible] = useState(false);
  const [password, setPassword] = useState('');
  const [authCode, setAuthCode] = useState('');
  
  const [codes, setCodes] = useState<string[]>(
    passedCodes.length > 0 ? passedCodes : [
      'CRT-2800', 'CRT-2937',
      'CRT-3074', 'CRT-3211',
      'CRT-3348', 'CRT-3485',
      'CRT-3622', 'CRT-3759'
    ]
  );

  const handleRegenerate = () => {
    setIsRegenerateModalVisible(true);
  };

  const handleConfirmRegenerate = async () => {
    if (!password || !authCode) {
      Alert.alert('Error', 'Please enter both password and 2FA code.');
      return;
    }
    try {
      const result = await regenerateMutation({ password, code: authCode }).unwrap();
      setCodes(result.data.recoveryCodes);
      setIsRegenerateModalVisible(false);
      setPassword('');
      setAuthCode('');
      Alert.alert('Success', 'New recovery codes generated.');
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to regenerate codes.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />

      {/* Decorative top-right curve */}
      <View style={styles.topRightCurve} />

      {/* Decorative bottom-left curve */}
      <View style={styles.bottomLeftCurve} />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={TEXT} />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>Recovery codes</Text>
        <Text style={styles.subtitle}>Save these once. Each code can only be used one time.</Text>

        <View style={styles.grid}>
          {codes.map((code, index) => (
            <View key={index} style={styles.codeBox}>
              <Text style={styles.codeText}>{code}</Text>
            </View>
          ))}
        </View>

        <View style={{ flex: 1 }} />

        <TouchableOpacity style={styles.regenerateBtn} onPress={handleRegenerate}>
          <Text style={styles.regenerateBtnText}>Regenerate codes</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={isRegenerateModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Regenerate Codes</Text>
            
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Account Password</Text>
              <TextInput 
                style={styles.input} 
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                placeholder="Enter password"
                placeholderTextColor="#8b95a1"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Authenticator Code</Text>
              <TextInput 
                style={styles.input} 
                value={authCode}
                onChangeText={setAuthCode}
                keyboardType="number-pad"
                maxLength={6}
                placeholder="6-digit code"
                placeholderTextColor="#8b95a1"
              />
            </View>
            
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setIsRegenerateModalVisible(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalDeleteBtn, { backgroundColor: '#f0a500' }]} onPress={handleConfirmRegenerate} disabled={isRegenerating}>
                {isRegenerating ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={[styles.modalDeleteText, { color: '#fff' }]}>Regenerate</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
  },
  topRightCurve: {
    position: 'absolute',
    top: -50,
    right: -50,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(96, 211, 165, 0.1)',
  },
  bottomLeftCurve: {
    position: 'absolute',
    bottom: -50,
    left: -50,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(96, 211, 165, 0.1)',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    zIndex: 10,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingBottom: 40,
    zIndex: 5,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: TEXT,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: SUBTEXT,
    marginBottom: 32,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  codeBox: {
    width: '48%',
    backgroundColor: CARD,
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 16,
  },
  codeText: {
    color: SUBTEXT,
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  regenerateBtn: {
    backgroundColor: CARD,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  regenerateBtnText: {
    color: TEXT,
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
