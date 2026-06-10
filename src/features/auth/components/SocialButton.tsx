import { FontAwesome5 } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity } from "react-native";

interface SocialButtonProps {
  provider: "facebook" | "google";
  onPress: () => void;
}

export default function SocialButton({ provider, onPress }: SocialButtonProps) {
  const isFacebook = provider === "facebook";

  return (
    <TouchableOpacity style={styles.button} onPress={onPress}>
      <FontAwesome5
        name={isFacebook ? "facebook" : "google"}
        size={20}
        color={isFacebook ? "#1877F2" : "#DB4437"}
        style={styles.icon}
      />
      <Text style={styles.text}>{isFacebook ? "Facebook" : "Google"}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#ffffff",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 8,
  },
  icon: {
    marginRight: 8,
  },
  text: {
    color: "#000000",
    fontSize: 14,
    fontWeight: "600",
  },
});
