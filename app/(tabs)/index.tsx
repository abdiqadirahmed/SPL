import { StyleSheet, View, Text, ScrollView, Dimensions, TouchableOpacity } from 'react-native';
import { useLeague } from '@/src/context/LeagueContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { SeasonSelector } from '@/src/components/SeasonSelector';

const { width } = Dimensions.get('window');

export default function StandingsScreen() {
  const { standings, teams, currentMatchweek, isLoading } = useLeague();
  const router = useRouter();

  if (isLoading) {
      return (
          <View style={styles.container}>
              <LinearGradient colors={['#E5D9F2', '#F5F0FA']} style={StyleSheet.absoluteFillObject} />
              <SafeAreaView style={styles.loadingContainer}>
                  <Text style={styles.loadingText}>Loading Standings...</Text>
              </SafeAreaView>
          </View>
      );
  }

  return (
    <View style={styles.container}>
       <LinearGradient
        colors={['#E5D9F2', '#F5F0FA']}
        style={StyleSheet.absoluteFillObject}
      />
      
      <SafeAreaView style={styles.safeArea}>
        {/* Header matching Fixtures screen */}
        <View style={styles.header}>
            <View style={styles.headerSide} />
            <View style={styles.headerCenter}>
                <Text style={styles.title}>League Table</Text>
                <SeasonSelector />
            </View>
            <View style={styles.headerSide} />
        </View>

        <View style={styles.tableBlock}>
            {/* Table Header Row */}
            <View style={styles.tableRowHeader}>
                <Text style={[styles.headerText, styles.colPos]}>#</Text>
                <Text style={[styles.headerText, styles.colTeam]}>Club</Text>
                <Text style={[styles.headerText, styles.colStat]}>MP</Text>
                <Text style={[styles.headerText, styles.colStat]}>W</Text>
                <Text style={[styles.headerText, styles.colStat]}>D</Text>
                <Text style={[styles.headerText, styles.colStat]}>L</Text>
                <Text style={[styles.headerText, styles.colStat]}>GD</Text>
                <Text style={[styles.headerText, styles.colStat, styles.bold]}>Pts</Text>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {standings.map((stat, index) => {
                const team = teams.find(t => t.id === stat.teamId);
                const isTop4 = index < 4;
                const isRelegation = index >= 17;
                
                return (
                <Animated.View 
                    key={stat.teamId}
                    entering={FadeInDown.delay(index * 50).duration(400)}
                >
                    <TouchableOpacity 
                        activeOpacity={0.7}
                        onPress={() => router.push(`/team/${stat.teamId}`)}
                    >
                        <BlurView intensity={80} tint="light" style={styles.tableRowContainer}>
                            <View style={styles.tableRow}>
                                <View style={styles.posContainer}>
                                    <Text style={[
                                        styles.cellText, 
                                        styles.colPos,
                                        isTop4 && styles.posTop4,
                                        isRelegation && styles.posRelegation
                                    ]}>{index + 1}</Text>
                                </View>
                                
                                <View style={[styles.colTeam, styles.teamNameContainer]}>
                                  {team?.logoUrl ? (
                                      <Image source={{ uri: team.logoUrl }} style={styles.teamLogoImage} contentFit="contain" />
                                  ) : (
                                      <View style={[styles.colorBadge, { backgroundColor: team?.logoColor || '#ccc' }]} />
                                  )}
                                  <Text style={[styles.cellText, styles.teamNameText]} numberOfLines={1}>{team?.shortName}</Text>
                                </View>

                                <Text style={[styles.cellText, styles.colStat]}>{stat.played}</Text>
                                <Text style={[styles.cellText, styles.colStat]}>{stat.won}</Text>
                                <Text style={[styles.cellText, styles.colStat]}>{stat.drawn}</Text>
                                <Text style={[styles.cellText, styles.colStat]}>{stat.lost}</Text>
                                <Text style={[styles.cellText, styles.colStat]}>{stat.goalDifference > 0 ? `+${stat.goalDifference}` : stat.goalDifference}</Text>
                                <Text style={[styles.cellText, styles.colStat, styles.bold]}>{stat.points}</Text>
                            </View>
                        </BlurView>
                    </TouchableOpacity>
                </Animated.View>
                );
            })}
            </ScrollView>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { fontSize: 16, color: '#A855F7', fontWeight: '600' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 12,
    zIndex: 10,
  },
  headerSide: { width: 44 },
  headerCenter: { flex: 1, alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '900', color: '#1A1A1A', letterSpacing: -0.5 },
  
  tableBlock: {
    flex: 1,
    paddingHorizontal: 15,
    marginTop: 10,
  },
  tableRowHeader: {
    flexDirection: 'row',
    paddingVertical: 15,
    paddingHorizontal: 10,
    marginBottom: 5,
  },
  tableRowContainer: {
    borderRadius: 16,
    marginBottom: 8,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.8)',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  scrollContent: {
      paddingBottom: 40,
  },
  headerText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7280',
    textAlign: 'center',
  },
  cellText: {
    fontSize: 14,
    color: '#111827',
    textAlign: 'center',
    fontWeight: '500',
  },
  bold: {
    fontWeight: '800',
    color: '#A855F7', // Highlight points in purple
  },
  posContainer: { width: 30, alignItems: 'center' },
  colPos: { width: 20, textAlign: 'center' },
  posTop4: { color: '#10B981', fontWeight: '800' }, // Green for Champions League
  posRelegation: { color: '#EF4444', fontWeight: '800' }, // Red for Relegation
  
  colTeam: { flex: 1, paddingLeft: 10, alignItems: 'flex-start' },
  colStat: { width: 35 },
  teamNameContainer: {
     flexDirection: 'row',
     alignItems: 'center',
  },
  colorBadge: {
      width: 20,
      height: 20,
      borderRadius: 10,
      marginRight: 8,
      borderWidth: 1,
      borderColor: 'rgba(0,0,0,0.1)'
  },
  teamLogoImage: {
      width: 24,
      height: 24,
      marginRight: 8,
  },
  teamNameText: {
      fontWeight: '700',
      textAlign: 'left',
  }
});

