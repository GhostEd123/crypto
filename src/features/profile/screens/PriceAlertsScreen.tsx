import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, ActivityIndicator, FlatList, Modal, TextInput } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useGetPriceAlertsQuery, useDeletePriceAlertMutation, useCreatePriceAlertMutation, useUpdatePriceAlertMutation, PriceAlert } from '../../auth/auth_services/user_services';

const BG = '#0B0E11';
const CARD = '#1a2228';
const TEXT = '#ffffff';
const SUBTEXT = '#8b95a1';
const GREEN = '#60d3a5';
const RED = '#f6465d';

export default function PriceAlertsScreen() {
  const router = useRouter();
  const { data: alertsResponse, isLoading } = useGetPriceAlertsQuery();
  const [createAlertMutation] = useCreatePriceAlertMutation();
  const [updateAlertMutation] = useUpdatePriceAlertMutation();
  const [deleteAlertMutation] = useDeletePriceAlertMutation();

  const alerts = alertsResponse?.data || [];

  const [alertToDelete, setAlertToDelete] = useState<PriceAlert | null>(null);
  const [isCreateModalVisible, setIsCreateModalVisible] = useState(false);
  const [editingAlertId, setEditingAlertId] = useState<string | null>(null);
  const [newSymbol, setNewSymbol] = useState('BTC');
  const [newDirection, setNewDirection] = useState<'above' | 'below'>('above');
  const [newPrice, setNewPrice] = useState('');

  const handleDelete = async () => {
    if (alertToDelete) {
      await deleteAlertMutation(alertToDelete.id);
      setAlertToDelete(null);
    }
  };

  const handleCreateOrEdit = async () => {
    if (!newSymbol || !newPrice) return;
    
    if (editingAlertId) {
      await updateAlertMutation({
        alertId: editingAlertId,
        direction: newDirection,
        targetPriceUsd: parseFloat(newPrice),
      });
    } else {
      await createAlertMutation({
        assetSymbol: newSymbol.toUpperCase(),
        direction: newDirection,
        targetPriceUsd: parseFloat(newPrice),
      });
    }
    setIsCreateModalVisible(false);
    setNewPrice('');
    setEditingAlertId(null);
  };

  const openCreateModal = () => {
    setEditingAlertId(null);
    setNewSymbol('BTC');
    setNewDirection('above');
    setNewPrice('');
    setIsCreateModalVisible(true);
  };

  const openEditModal = (item: PriceAlert) => {
    setEditingAlertId(item.id);
    setNewSymbol(item.assetSymbol);
    setNewDirection(item.direction);
    setNewPrice(item.targetPriceUsd.toString());
    setIsCreateModalVisible(true);
  };

  const handleToggleActive = async (item: PriceAlert) => {
    if (item.triggeredAt) return;
    await updateAlertMutation({
      alertId: item.id,
      isActive: !item.isActive,
    });
  };

  const renderAlert = ({ item }: { item: PriceAlert }) => {
    let iconColor = GREEN;
    let statusText = 'On';
    let subtext = 'Active - push notification on';

    if (item.triggeredAt) {
      iconColor = GREEN;
      statusText = 'Read';
      subtext = 'Triggered today';
    } else if (!item.isActive) {
      iconColor = RED;
      statusText = 'Off';
      subtext = 'Paused';
    }

    const title = `${item.assetSymbol} ${item.direction} $${item.targetPriceUsd.toLocaleString()}`;

    const renderLeftActions = () => (
      <TouchableOpacity 
        style={styles.swipeDeleteAction}
        onPress={() => setAlertToDelete(item)}
      >
        <Ionicons name="trash" size={24} color="#fff" />
      </TouchableOpacity>
    );

    const renderRightActions = () => (
      <TouchableOpacity 
        style={styles.swipeEditAction}
        onPress={() => openEditModal(item)}
      >
        <Ionicons name="pencil" size={24} color="#fff" />
      </TouchableOpacity>
    );

    return (
      <Swipeable
        renderLeftActions={renderLeftActions}
        renderRightActions={renderRightActions}
        friction={2}
      >
        <TouchableOpacity 
          style={styles.alertItem}
          onPress={() => handleToggleActive(item)}
        >
          <View style={styles.alertIconWrapper}>
            <View style={[styles.alertIconInner, { backgroundColor: iconColor }]} />
          </View>
          <View style={styles.alertInfo}>
            <Text style={styles.alertName}>{title}</Text>
            <Text style={styles.alertSub}>{subtext}</Text>
          </View>
          <Text style={[styles.alertStatus, { color: iconColor === RED ? RED : GREEN }]}>{statusText}</Text>
        </TouchableOpacity>
      </Swipeable>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />

      {/* Decorative curves */}
      <View style={styles.topRightCurve} />
      <View style={styles.bottomLeftCurve} />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={TEXT} />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>Price alerts</Text>
        <Text style={styles.subtitle}>Create, edit, pause, or delete market alerts.</Text>

        <TouchableOpacity style={styles.createBtn} onPress={openCreateModal}>
          <Text style={styles.createBtnText}>Create alert</Text>
        </TouchableOpacity>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator color={GREEN} size="large" />
          </View>
        ) : (
          <FlatList
            data={alerts}
            keyExtractor={item => item.id}
            renderItem={renderAlert}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>

      {/* Delete Modal */}
      <Modal visible={!!alertToDelete} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Delete alert?</Text>
            <Text style={styles.modalText}>
              This removes the {alertToDelete?.assetSymbol} {alertToDelete?.direction} ${alertToDelete?.targetPriceUsd.toLocaleString()} alert from your list.
            </Text>
            
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setAlertToDelete(null)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalDeleteBtn} onPress={handleDelete}>
                <Text style={styles.modalDeleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Create Modal */}
      <Modal visible={isCreateModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{editingAlertId ? 'Edit Alert' : 'Create Alert'}</Text>
            
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Asset Symbol</Text>
              <TextInput 
                style={styles.input} 
                value={newSymbol}
                onChangeText={setNewSymbol}
                placeholder="e.g. BTC"
                placeholderTextColor={SUBTEXT}
                editable={!editingAlertId}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Direction</Text>
              <View style={styles.directionToggle}>
                <TouchableOpacity 
                  style={[styles.directionBtn, newDirection === 'above' && styles.directionBtnActive]}
                  onPress={() => setNewDirection('above')}
                >
                  <Text style={[styles.directionText, newDirection === 'above' && styles.directionTextActive]}>Above</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.directionBtn, newDirection === 'below' && styles.directionBtnActive]}
                  onPress={() => setNewDirection('below')}
                >
                  <Text style={[styles.directionText, newDirection === 'below' && styles.directionTextActive]}>Below</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Target Price (USD)</Text>
              <TextInput 
                style={styles.input} 
                value={newPrice}
                onChangeText={setNewPrice}
                placeholder="e.g. 72000"
                keyboardType="numeric"
                placeholderTextColor={SUBTEXT}
              />
            </View>
            
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setIsCreateModalVisible(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalDeleteBtn, { backgroundColor: GREEN }]} onPress={handleCreateOrEdit}>
                <Text style={[styles.modalDeleteText, { color: '#000' }]}>{editingAlertId ? 'Save' : 'Create'}</Text>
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
    marginBottom: 24,
  },
  createBtn: {
    backgroundColor: GREEN,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 24,
  },
  createBtnText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '700',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingBottom: 40,
  },
  alertItem: {
    backgroundColor: CARD,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  alertIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  alertIconInner: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  alertInfo: {
    flex: 1,
  },
  alertName: {
    color: TEXT,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  alertSub: {
    color: SUBTEXT,
    fontSize: 12,
  },
  alertStatus: {
    fontSize: 14,
    fontWeight: '500',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: CARD,
    borderRadius: 16,
    padding: 24,
    width: '100%',
  },
  modalTitle: {
    color: TEXT,
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 12,
  },
  modalText: {
    color: SUBTEXT,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 24,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalCancelBtn: {
    flex: 1,
    backgroundColor: '#0f1418',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalCancelText: {
    color: TEXT,
    fontSize: 15,
    fontWeight: '600',
  },
  modalDeleteBtn: {
    flex: 1,
    backgroundColor: RED,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalDeleteText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    color: SUBTEXT,
    fontSize: 14,
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#0f1418',
    color: TEXT,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
  },
  directionToggle: {
    flexDirection: 'row',
    backgroundColor: '#0f1418',
    borderRadius: 12,
    padding: 4,
  },
  directionBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
  },
  directionBtnActive: {
    backgroundColor: CARD,
  },
  directionText: {
    color: SUBTEXT,
    fontSize: 15,
    fontWeight: '600',
  },
  directionTextActive: {
    color: TEXT,
  },
  swipeDeleteAction: {
    backgroundColor: RED,
    justifyContent: 'center',
    paddingHorizontal: 20,
    borderRadius: 12,
    marginBottom: 12,
  },
  swipeEditAction: {
    backgroundColor: '#f0a500',
    justifyContent: 'center',
    paddingHorizontal: 20,
    borderRadius: 12,
    marginBottom: 12,
    marginLeft: 8,
  },
});
