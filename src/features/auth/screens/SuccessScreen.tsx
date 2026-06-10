import CustomButton from "@/src/components/CustomButton";
import { useRouter } from "expo-router";
import { Image, SafeAreaView, StyleSheet, Text, View } from "react-native";

export default function SuccessScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Image
          source={require("../../../../assets/images/success.png")}
          style={styles.image}
          resizeMode="contain"
        />

        <Text style={styles.title}>
          Your account has been{"\n"}successfully created!
        </Text>

        <CustomButton
          title="Get Started"
          onPress={() => {
            router.replace("/(tabs)/home" as any);
          }}
          style={styles.button}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121619",
  },
  content: {
    flex: 1,
    padding: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  image: {
    width: "80%",
    height: "40%",
    marginBottom: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#ffffff",
    textAlign: "center",
    marginBottom: 40,
    lineHeight: 32,
  },
  button: {
    width: "100%",
  },
});
