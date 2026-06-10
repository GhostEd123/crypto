import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';

interface AuthTabsProps {
  activeTab: 'signin' | 'signup';
}

export default function AuthTabs({ activeTab }: AuthTabsProps) {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <TouchableOpacity 
        style={[styles.tab, activeTab === 'signin' && styles.activeTab]}
        onPress={() => router.replace('/login')}
      >
        <Text style={[styles.tabText, activeTab === 'signin' && styles.activeTabText]}>Sign in</Text>
      </TouchableOpacity>
      
      <TouchableOpacity 
        style={[styles.tab, activeTab === 'signup' && styles.activeTab]}
        onPress={() => router.replace('/signup')}
      >
        <Text style={[styles.tabText, activeTab === 'signup' && styles.activeTabText]}>Sign up</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#1a2228',
    borderRadius: 30,
    padding: 4,
    marginBottom: 40,
    alignSelf: 'center',
    width: '80%',
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 26,
  },
  activeTab: {
    backgroundColor: '#2d3748',
  },
  tabText: {
    color: '#5a6572',
    fontSize: 14,
    fontWeight: '600',
  },
  activeTabText: {
    color: '#ffffff',
  },
});
