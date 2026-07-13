import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, ActivityIndicator, FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useGetDevicesQuery, DeviceRecord } from '../../auth/auth_services/user_services';

const BG = '#0B0E11';
const CARD = '#1a2228';
const TEXT = '#ffffff';
const SUBTEXT = '#8b95a1';
const GREEN = '#60d3a5';

export default function DevicesScreen() {
  const router = useRouter();
  const { data: devicesResponse, isLoading } = useGetDevicesQuery();
  const devices = devicesResponse?.data || [];

  const renderDevice = ({ item, index }: { item: DeviceRecord, index: number }) => {
    // Determine friendly name and icon
    let friendlyName = 'Unknown Device';
    let subtext = `${item.platform} - Push enabled`;
    let statusText = index === 0 ? 'Current' : 'Active';

    if (item.platform.toLowerCase() === 'ios') {
      friendlyName = 'iPhone (iOS)';
    } else if (item.platform.toLowerCase() === 'android') {
      friendlyName = 'Android Device';
    } else if (item.platform.toLowerCase() === 'web') {
      friendlyName = 'Chrome browser';
      subtext = `Web - Last seen ${new Date(item.lastSeenAt).toLocaleDateString()}`;
    }

    return (
      <View style={styles.deviceItem}>
        <View style={styles.deviceIconWrapper}>
          <View style={styles.deviceIconInner} />
        </View>
        <View style={styles.deviceInfo}>
          <Text style={styles.deviceName}>{friendlyName}</Text>
          <Text style={styles.deviceSub}>{subtext}</Text>
        </View>
        <Text style={styles.deviceStatus}>{statusText}</Text>
      </View>
    );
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
        <Text style={styles.title}>Devices</Text>
        <Text style={styles.subtitle}>Registered devices for push notification and session awareness.</Text>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator color={GREEN} size="large" />
          </View>
        ) : (
          <FlatList
            data={devices}
            keyExtractor={item => item.id}
            renderItem={renderDevice}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            ListFooterComponent={() => (
              <View style={styles.infoBox}>
                <Text style={styles.infoBoxTitle}>No unknown devices</Text>
                <Text style={styles.infoBoxText}>
                  New device alerts appear here after sign in from another device.
                </Text>
              </View>
            )}
          />
        )}
      </View>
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
    marginBottom: 32,
    paddingRight: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingBottom: 40,
  },
  deviceItem: {
    backgroundColor: CARD,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  deviceIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(96, 211, 165, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  deviceIconInner: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: GREEN,
  },
  deviceInfo: {
    flex: 1,
  },
  deviceName: {
    color: TEXT,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  deviceSub: {
    color: SUBTEXT,
    fontSize: 12,
  },
  deviceStatus: {
    color: GREEN,
    fontSize: 14,
    fontWeight: '500',
  },
  infoBox: {
    backgroundColor: CARD,
    borderRadius: 12,
    padding: 20,
    marginTop: 20,
  },
  infoBoxTitle: {
    color: TEXT,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  infoBoxText: {
    color: SUBTEXT,
    fontSize: 14,
    lineHeight: 20,
  },
});
