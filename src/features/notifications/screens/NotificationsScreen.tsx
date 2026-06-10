import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useState } from "react";
import {
    FlatList,
    Image,
    SafeAreaView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

const NotificationItem = ({ type, title, message, time, isRead }: any) => (
  <TouchableOpacity style={styles.notificationItem}>
    <View style={styles.notificationHeader}>
      <Text style={styles.notificationTitle}>{title}</Text>
      {!isRead && <View style={styles.unreadDot} />}
    </View>
    <Text style={styles.notificationMessage} numberOfLines={2}>
      {message}
    </Text>
  </TouchableOpacity>
);

export default function NotificationsScreen() {
  const router = useRouter();
  const [isEmpty, setIsEmpty] = useState(false);

  const notifications = [
    {
      id: "1",
      title: "Withdrawal Successful",
      message: "You have successfully withdrawn Lorem ipsum dolor sit...",
      time: "2 mins ago",
      isRead: false,
    },
    {
      id: "2",
      title: "Deposit Successful",
      message: "You have successfully deposited Lorem ipsum dolor sit...",
      time: "1 hour ago",
      isRead: false,
    },
    {
      id: "3",
      title: "Login From An Unknown Device",
      message: "Your account was logged from an unknown device lorem...",
      time: "3 hours ago",
      isRead: false,
      isWarning: true,
    },
    {
      id: "4",
      title: "Withdrawal Successful",
      message: "You have successfully withdrawn Lorem ipsum dolor sit...",
      time: "5 hours ago",
      isRead: true,
    },
    {
      id: "5",
      title: "Withdrawal Successful",
      message: "You have successfully withdrawn Lorem ipsum dolor sit...",
      time: "1 day ago",
      isRead: true,
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />

      <View style={styles.header}>
        <TouchableOpacity style={styles.profileButton}>
          <Image
            source={{ uri: "https://i.pravatar.cc/100" }}
            style={styles.avatar}
          />
        </TouchableOpacity>

        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.headerIcon}>
            <Ionicons name="search-outline" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerIcon}>
            <Ionicons name="copy-outline" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerIcon}>
            <Ionicons name="notifications-outline" size={24} color="#00C087" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.subHeader}>
        <Text style={styles.title}>Notifications</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={() => setIsEmpty(!isEmpty)}>
            <Text style={styles.markReadAll}>Mark Read All</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.filterButton}>
            <Ionicons name="filter-outline" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {
      // isEmpty ? (
      //   <View style={styles.emptyContainer}>
      //     <Image
      //       source={{
      //         uri: "https://cdn-icons-png.flaticon.com/512/5968/5968260.png",
      //       }} // Placeholder for illustration
      //       style={styles.emptyImage}
      //     />
      //     <Text style={styles.emptyTitle}>You have no notifications</Text>
      //     <Text style={styles.emptySubtitle}>Lorem ipsum lorem ipsum</Text>
      //   </View>
      // ) :
       (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <NotificationItem
              title={item.title}
              message={item.message}
              isRead={item.isRead}
            />
          )}
          contentContainerStyle={styles.listContent}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0E11",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  profileButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: "#1E2329",
  },
  avatar: {
    width: "100%",
    height: "100%",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
  },
  headerIcon: {
    marginLeft: 20,
  },
  subHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    marginVertical: 16,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "bold",
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
  },
  markReadAll: {
    color: "#848E9C",
    fontSize: 12,
    marginRight: 16,
  },
  filterButton: {
    padding: 4,
  },
  listContent: {
    paddingHorizontal: 16,
  },
  notificationItem: {
    marginBottom: 24,
  },
  notificationHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  notificationTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
  unreadDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#00C087",
  },
  notificationMessage: {
    color: "#848E9C",
    fontSize: 12,
    lineHeight: 18,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingBottom: 100,
  },
  emptyImage: {
    width: 120,
    height: 120,
    marginBottom: 24,
    opacity: 0.5,
  },
  emptyTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 8,
  },
  emptySubtitle: {
    color: "#848E9C",
    fontSize: 12,
  },
});
