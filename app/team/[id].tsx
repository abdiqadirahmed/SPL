import { StyleSheet, View, Text, TouchableOpacity, FlatList } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useLeague, PlayerStats } from '@/src/context/LeagueContext';
import { Player } from '@/src/data/mockTeams';
import { useState } from 'react';

export default function TeamDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { teams, matches, standings, playerStats } = useLeague();
  const [activeTab, setActiveTab] = useState<'Matches' | 'Squad'>('Matches');

  const team = teams.find(t => t.id === id);
  const teamStats = standings.find(s => s.teamId === id);
  const teamMatches = matches.filter(m => m.homeTeamId === id || m.awayTeamId === id)
    .sort((a, b) => b.matchweek - a.matchweek);

  if (!team || !teamStats) {
    return (
      <View style={styles.container}>
        <Text>Team not found</Text>
      </View>
    );
  }

  const getPlayerStat = (playerId: string): PlayerStats => {
    return playerStats.find(s => s.playerId === playerId) || { playerId, goals: 0, assists: 0, cleanSheets: 0, yellowCards: 0, redCards: 0 };
  };

  const renderMatchItem = ({ item }: { item: typeof matches[0] }) => {
    const isHome = item.homeTeamId === team.id;
    const opponentId = isHome ? item.awayTeamId : item.homeTeamId;
    const opponent = teams.find(t => t.id === opponentId);
    
    let result = '-';
    let resultColor = '#6B7280';
    if (item.isCompleted) {
        if (item.homeScore === item.awayScore) {
            result = 'D';
            resultColor = '#F59E0B';
        } else if ((isHome && item.homeScore! > item.awayScore!) || (!isHome && item.awayScore! > item.homeScore!)) {
            result = 'W';
            resultColor = '#10B981';
        } else {
            result = 'L';
            resultColor = '#EF4444';
        }
    }

    return (
      <BlurView intensity={60} tint="light" style={styles.matchCard}>
        <Text style={styles.matchWeek}>Week {item.matchweek}</Text>
        <View style={styles.matchInfo}>
            {team.logoUrl && isHome ? (
                <Image source={{ uri: team.logoUrl }} style={styles.miniBadge} />
            ) : opponent?.logoUrl && !isHome ? (
                <Image source={{ uri: opponent.logoUrl }} style={styles.miniBadge} />
            ) : (
                <View style={[styles.miniBadge, { backgroundColor: isHome ? team.logoColor : (opponent?.logoColor || '#CCC') }]} />
            )}
            
            <Text style={styles.matchScore}>
                {item.isCompleted ? `${item.homeScore} - ${item.awayScore}` : 'vs'}
            </Text>

            {team.logoUrl && !isHome ? (
                <Image source={{ uri: team.logoUrl }} style={styles.miniBadge} />
            ) : opponent?.logoUrl && isHome ? (
                <Image source={{ uri: opponent.logoUrl }} style={styles.miniBadge} />
            ) : (
                <View style={[styles.miniBadge, { backgroundColor: isHome ? (opponent?.logoColor || '#CCC') : team.logoColor }]} />
            )}
        </View>
        <View style={[styles.resultBadge, { backgroundColor: resultColor }]}>
            <Text style={styles.resultText}>{result}</Text>
        </View>
      </BlurView>
    );
  };

  const renderPlayerItem = ({ item }: { item: Player }) => {
    const stats = getPlayerStat(item.id);
    return (
        <BlurView intensity={60} tint="light" style={styles.playerCard}>
            <Image 
                source={{ uri: item.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${item.id}` }} 
                style={styles.playerImage} 
            />
            <View style={styles.playerInfo}>
                <Text style={styles.playerName}>{item.name}</Text>
                <Text style={styles.playerPosition}>{item.position}</Text>
            </View>
            <View style={styles.playerStatsContainer}>
                <View style={styles.statIconGroup}>
                    <IconSymbol name="soccerball" size={14} color="#A855F7" />
                    <Text style={styles.statLineText}>{stats.goals}</Text>
                </View>
                <View style={styles.statIconGroup}>
                    <Text style={{ fontSize: 14 }}>👟</Text>
                    <Text style={styles.statLineText}>{stats.assists}</Text>
                </View>
                <View style={styles.statIconGroup}>
                    <View style={[styles.cardIcon, { backgroundColor: '#F59E0B' }]} />
                    <Text style={styles.statLineText}>{stats.yellowCards}</Text>
                </View>
                <View style={styles.statIconGroup}>
                    <View style={[styles.cardIcon, { backgroundColor: '#EF4444' }]} />
                    <Text style={styles.statLineText}>{stats.redCards}</Text>
                </View>
            </View>
        </BlurView>
    );
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <LinearGradient colors={['#E5D9F2', '#F5F0FA']} style={StyleSheet.absoluteFillObject} />
      
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                <IconSymbol name="chevron.left" size={24} color="#1A1A1A" />
            </TouchableOpacity>
        </View>

        <View style={styles.heroSection}>
            {team.logoUrl ? (
                <Image source={{ uri: team.logoUrl }} style={styles.teamLogoLarge} />
            ) : (
                <View style={[styles.teamLogoLarge, { backgroundColor: team.logoColor }]}>
                    <Text style={styles.logoInitial}>{team.name[0]}</Text>
                </View>
            )}
            <Text style={styles.teamNameLarge}>{team.name}</Text>
            <Text style={styles.teamShortName}>{team.shortName}</Text>
        </View>

        <View style={styles.statsRow}>
            <View style={styles.statBox}>
                <Text style={styles.statVal}>{teamStats.points}</Text>
                <Text style={styles.statLabel}>PTS</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
                <Text style={styles.statVal}>{teamStats.played}</Text>
                <Text style={styles.statLabel}>PL</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
                <Text style={styles.statVal}>{teamStats.goalDifference > 0 ? `+${teamStats.goalDifference}` : teamStats.goalDifference}</Text>
                <Text style={styles.statLabel}>GD</Text>
            </View>
        </View>

        <View style={styles.tabContainer}>
            <TouchableOpacity 
                onPress={() => setActiveTab('Matches')}
                style={[styles.tab, activeTab === 'Matches' && styles.activeTab]}
            >
                <Text style={[styles.tabText, activeTab === 'Matches' && styles.activeTabText]}>Matches</Text>
            </TouchableOpacity>
            <TouchableOpacity 
                onPress={() => setActiveTab('Squad')}
                style={[styles.tab, activeTab === 'Squad' && styles.activeTab]}
            >
                <Text style={[styles.tabText, activeTab === 'Squad' && styles.activeTabText]}>Squad</Text>
            </TouchableOpacity>
        </View>

        {activeTab === 'Matches' ? (
            <FlatList
                data={teamMatches}
                keyExtractor={(item) => item.id}
                renderItem={renderMatchItem}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
            />
        ) : (
            <FlatList
                data={team.players}
                keyExtractor={(item) => item.id}
                renderItem={renderPlayerItem}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
            />
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  header: { padding: 15 },
  backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.5)', justifyContent: 'center', alignItems: 'center' },
  heroSection: { alignItems: 'center', marginBottom: 20 },
  teamLogoLarge: { width: 100, height: 100, borderRadius: 50, justifyContent: 'center', alignItems: 'center', elevation: 10, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 10 },
  logoInitial: { fontSize: 40, fontWeight: '800', color: '#FFF' },
  teamNameLarge: { fontSize: 24, fontWeight: '800', color: '#1A1A1A', marginTop: 15 },
  teamShortName: { fontSize: 16, color: '#6B7280', fontWeight: '600' },
  statsRow: { flexDirection: 'row', paddingHorizontal: 40, paddingVertical: 20, justifyContent: 'space-between', alignItems: 'center' },
  statBox: { alignItems: 'center' },
  statVal: { fontSize: 22, fontWeight: '800', color: '#1A1A1A' },
  statLabel: { fontSize: 12, fontWeight: '700', color: '#9CA3AF', marginTop: 4 },
  statDivider: { width: 1, height: 30, backgroundColor: 'rgba(0,0,0,0.1)' },
  tabContainer: { flexDirection: 'row', marginHorizontal: 20, marginBottom: 15, backgroundColor: 'rgba(0,0,0,0.05)', borderRadius: 12, padding: 4 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  activeTab: { backgroundColor: '#FFF' },
  tabText: { fontSize: 14, fontWeight: '700', color: '#6B7280' },
  activeTabText: { color: '#A855F7' },
  listContent: { paddingHorizontal: 20, paddingBottom: 40 },
  matchCard: { flexDirection: 'row', alignItems: 'center', padding: 15, borderRadius: 16, marginBottom: 12, backgroundColor: 'rgba(255,255,255,0.4)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },
  matchWeek: { width: 60, fontSize: 12, fontWeight: '700', color: '#9CA3AF' },
  matchInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  miniBadge: { width: 14, height: 14, borderRadius: 7, marginHorizontal: 8, borderWidth: 1, borderColor: 'rgba(0,0,0,0.1)' },
  matchScore: { fontSize: 16, fontWeight: '800', color: '#1A1A1A' },
  resultBadge: { width: 24, height: 24, borderRadius: 6, justifyContent: 'center', alignItems: 'center' },
  resultText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
  playerCard: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 16, marginBottom: 12, backgroundColor: 'rgba(255,255,255,0.4)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },
  playerImage: { width: 50, height: 50, borderRadius: 25, backgroundColor: 'rgba(0,0,0,0.05)' },
  playerInfo: { flex: 1, marginLeft: 15 },
  playerName: { fontSize: 16, fontWeight: '700', color: '#1A1A1A' },
  playerPosition: { fontSize: 12, fontWeight: '600', color: '#6B7280', marginTop: 2 },
  playerStatsContainer: { flexDirection: 'row', alignItems: 'center' },
  statIconGroup: { flexDirection: 'row', alignItems: 'center', marginLeft: 12 },
  statLineText: { fontSize: 12, fontWeight: '700', color: '#1A1A1A', marginLeft: 4 },
  cardIcon: { width: 8, height: 12, borderRadius: 2 },
});
