import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";
import {
    Dimensions,
    Image,
    SafeAreaView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

const { width } = Dimensions.get("window");

export default function MyQRCodeScreen() {
  const router = useRouter();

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
          <TouchableOpacity
            style={styles.headerIcon}
            onPress={() => router.push("/notifications" as any)}
          >
            <Ionicons name="notifications-outline" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.currencyToggle}>
          <Text style={styles.toggleTextInactive}>USD</Text>
          <Text style={styles.toggleTextActive}>BITS</Text>
        </View>

        <Text style={styles.balance}>BTC 40,059.83</Text>

        <View style={styles.qrCard}>
          <Text style={styles.qrTitle}>My QR code</Text>
          <View style={styles.qrContainer}>
            <Image
              source={{
                uri: "https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=BTC_ADDRESS_PLACEHOLDER",
              }}
              style={styles.qrImage}
            />
          </View>

          <Text style={styles.addressLabel}>ADDRESS</Text>
          <View style={styles.addressContainer}>
            <Text style={styles.addressText} numberOfLines={1}>
              n2a6dirgMNYdk6P5zj36VYonXsraXxX4C
            </Text>
            <TouchableOpacity style={styles.copyButton}>
              <Ionicons name="copy" size={16} color="#00C087" />
            </TouchableOpacity>
          </View>

          <Text style={styles.disclaimer}>
            Duis aute irure dolor in reprehenderit in voluptate velit esse
            cillum dolore.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.scanButton}
          onPress={() => router.push("/scan-qr" as any)}
        >
          <Ionicons
            name="scan-outline"
            size={20}
            color="#00C087"
            style={{ marginRight: 8 }}
          />
          <Text style={styles.scanButtonText}>Scan QR code</Text>
        </TouchableOpacity>
      </View>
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
  content: {
    flex: 1,
    alignItems: "center",
    paddingTop: 20,
    paddingHorizontal: 24,
  },
  currencyToggle: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  toggleTextInactive: {
    color: "#848E9C",
    fontSize: 12,
    marginRight: 8,
  },
  toggleTextActive: {
    color: "#00C087",
    fontSize: 12,
    fontWeight: "bold",
  },
  balance: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 40,
  },
  qrCard: {
    width: "100%",
    backgroundColor: "#1E2329",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    marginBottom: 40,
  },
  qrTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 24,
  },
  qrContainer: {
    width: 200,
    height: 200,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
    marginBottom: 24,
  },
  qrImage: {
    width: "100%",
    height: "100%",
  },
  addressLabel: {
    color: "#848E9C",
    fontSize: 10,
    fontWeight: "bold",
    marginBottom: 8,
  },
  addressContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0B0E11",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 16,
    width: "100%",
  },
  addressText: {
    color: "#848E9C",
    fontSize: 11,
    flex: 1,
  },
  copyButton: {
    marginLeft: 8,
  },
  disclaimer: {
    color: "#848E9C",
    fontSize: 10,
    textAlign: "center",
    lineHeight: 14,
  },
  scanButton: {
    flexDirection: "row",
    width: "100%",
    height: 56,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#00C087",
    justifyContent: "center",
    alignItems: "center",
  },
  scanButtonText: {
    color: "#00C087",
    fontSize: 16,
    fontWeight: "bold",
  },
});
