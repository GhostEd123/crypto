import React from 'react';
import { StyleSheet, View, Text, ScrollView, TouchableOpacity, Image, SafeAreaView } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

const MenuItem = ({ icon, label, onPress, iconType = 'Ionicons' }: any) => {
  const IconComponent = iconType === 'Ionicons' ? Ionicons : MaterialCommunityIcons;
  return (
    <TouchableOpacity style={styles.menuItem} onPress={onPress}>
      <View style={styles.menuItemIcon}>
        <IconComponent name={icon} size={24} color="#00C087" />
      </View>
      <Text style={styles.menuItemLabel}>{label}</Text>
    </TouchableOpacity>
  );
};

export default function MenuScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          <Text style={styles.headerTitle}>Menu</Text>
        </TouchableOpacity>
        <TouchableOpacity>
          <Ionicons name="ellipsis-vertical" size={20} color="#848E9C" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* User Info */}
        <View style={styles.userCard}>
          <View style={styles.userLeft}>
            <Image
              source={{ uri: 'https://i.pravatar.cc/100' }}
              style={styles.userAvatar}
            />
            <View style={styles.userInfo}>
              <Text style={styles.userName}>User 1234</Text>
              <Text style={styles.userId}>ID: 1234567890</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.editButton}>
            <Text style={styles.editButtonText}>Edit Profile</Text>
          </TouchableOpacity>
        </View>

        {/* Common Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Common</Text>
          <View style={styles.menuGrid}>
            <MenuItem icon="swap-horizontal" label="Transfer" />
            <MenuItem icon="arrow-down-circle" label="Deposit" />
            <MenuItem icon="list-outline" label="Orders" />
            <MenuItem 
              icon="people-outline" 
              label="Referral" 
              onPress={() => router.push('/referral' as any)} 
            />
          </View>
        </View>

        {/* Trade Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Trade</Text>
          <View style={styles.menuGrid}>
            <MenuItem icon="repeat" label="Convert" />
            <MenuItem icon="radio-button-on" label="Spot" />
            <MenuItem icon="flash-outline" label="Margin" />
            <MenuItem icon="grid-outline" label="Grid Trading" />
            <MenuItem icon="water-outline" label="Liquid Swap" />
          </View>
        </View>

        {/* Security Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Security</Text>
          <View style={styles.menuGrid}>
            <MenuItem
              icon="shield-checkmark-outline"
              label="Set up 2FA"
              onPress={() => router.push('/setup-2fa' as any)}
            />
            <MenuItem icon="key-outline" label="Change Password" />
            <MenuItem icon="phone-portrait-outline" label="Devices" />
          </View>
        </View>

        {/* Finance Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Finance</Text>
          <View style={styles.menuGrid}>
            <MenuItem icon="safe-square-outline" label="Savings" iconType="MaterialCommunityIcons" />
            <MenuItem icon="layers-outline" label="Staking" />
            <MenuItem icon="card-outline" label="Pay" />
            <MenuItem icon="cash-outline" label="Crypto Loans" />
            <MenuItem icon="pool" label="Pool" iconType="MaterialCommunityIcons" />
            <MenuItem icon="logo-euro" label="ETH 2.0" />
            <MenuItem icon="rocket-outline" label="Launchpad" />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B0E11',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  content: {
    paddingBottom: 40,
  },
  userCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1E2329',
    margin: 16,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2B3139',
  },
  userLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  userInfo: {
    marginLeft: 12,
  },
  userName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  userId: {
    color: '#848E9C',
    fontSize: 12,
    marginTop: 2,
  },
  editButton: {
    backgroundColor: '#00C087',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  editButtonText: {
    color: '#0B0E11',
    fontSize: 12,
    fontWeight: 'bold',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    color: '#848E9C',
    fontSize: 14,
    fontWeight: '500',
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 8,
  },
  menuItem: {
    width: '25%',
    alignItems: 'center',
    marginBottom: 20,
  },
  menuItemIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1E2329',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  menuItemLabel: {
    color: '#FFFFFF',
    fontSize: 11,
    textAlign: 'center',
  },
});
