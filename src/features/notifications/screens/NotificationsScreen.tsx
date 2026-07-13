import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, ActivityIndicator, FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useGetNotificationsQuery, useMarkNotificationReadMutation, useMarkAllNotificationsReadMutation, Notification } from '../../auth/auth_services/user_services';

const BG = '#0B0E11';
const CARD = '#1a2228';
const TEXT = '#ffffff';
const SUBTEXT = '#8b95a1';
const GREEN = '#60d3a5';

const timeago = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hours ago`;
  const days = Math.floor(hours / 24);
  return `${days} days ago`;
};

const getIconName = (type: string, title: string, body: string) => {
  const text = (type + ' ' + title + ' ' + body).toLowerCase();
  if (text.includes('swap')) return 'swap-horizontal';
  if (text.includes('buy') || text.includes('bought')) return 'arrow-down';
  if (text.includes('sell') || text.includes('sold')) return 'arrow-up';
  return 'notifications';
};

export default function NotificationsScreen() {
  const router = useRouter();
  const { data: notifResponse, isLoading } = useGetNotificationsQuery();
  const [markRead] = useMarkNotificationReadMutation();
  const [markAllRead] = useMarkAllNotificationsReadMutation();
  
  const notifications = notifResponse?.data || [];

  const handleMarkAllAsRead = async () => {
    await markAllRead();
  };

  const handlePressNotification = async (item: Notification) => {
    if (!item.isRead) {
      await markRead(item.id);
    }
  };

  const renderItem = ({ item }: { item: Notification }) => {
    const isUnread = !item.isRead;
    return (
      <TouchableOpacity 
        style={styles.notifItem}
        onPress={() => handlePressNotification(item)}
      >
        <View style={styles.notifIconWrapper}>
          <Ionicons name={getIconName(item.type, item.title, item.body) as any} size={20} color={GREEN} />
        </View>
        <View style={styles.notifInfo}>
          <Text style={styles.notifTitle}>{item.title}</Text>
          <Text style={styles.notifSub} numberOfLines={2}>{item.body}</Text>
        </View>
        <Text style={[styles.notifTime, { color: isUnread ? GREEN : SUBTEXT }]}>
          {timeago(item.createdAt)}
        </Text>
      </TouchableOpacity>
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
        <Text style={styles.title}>Notifications</Text>
        <Text style={styles.subtitle}>Security, KYC, transaction, and alert messages.</Text>

        {notifications.length > 0 && (
          <TouchableOpacity style={styles.markAllBtn} onPress={handleMarkAllAsRead}>
            <Text style={styles.markAllText}>Mark all as read</Text>
          </TouchableOpacity>
        )}

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator color={GREEN} size="large" />
          </View>
        ) : notifications.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>All caught up</Text>
              <Text style={styles.emptySub}>
                When the list is empty, show this calm state instead of a blank screen.
              </Text>
            </View>
          </View>
        ) : (
          <FlatList
            data={notifications}
            keyExtractor={item => item.id}
            renderItem={renderItem}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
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
    marginBottom: 24,
  },
  markAllBtn: {
    backgroundColor: CARD,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 24,
  },
  markAllText: {
    color: TEXT,
    fontSize: 15,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingBottom: 40,
  },
  notifItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CARD,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  notifIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(96, 211, 165, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  notifInfo: {
    flex: 1,
    marginRight: 16,
  },
  notifTitle: {
    color: TEXT,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  notifSub: {
    color: SUBTEXT,
    fontSize: 12,
    lineHeight: 16,
  },
  notifTime: {
    fontSize: 14,
    fontWeight: '500',
  },
  emptyContainer: {
    flex: 1,
    marginTop: 20,
  },
  emptyCard: {
    backgroundColor: CARD,
    borderRadius: 16,
    padding: 24,
  },
  emptyTitle: {
    color: TEXT,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptySub: {
    color: SUBTEXT,
    fontSize: 14,
    lineHeight: 20,
  },
});

