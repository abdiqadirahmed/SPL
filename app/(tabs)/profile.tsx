import { StyleSheet, View, Text, TouchableOpacity, FlatList, Image, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useLeague } from '@/src/context/LeagueContext';
import { useState, useMemo } from 'react';
import { SeasonSelector } from '@/src/components/SeasonSelector';

type StatTab = 'goals' | 'assists' | 'cleansheets' | 'h2h';

export default function StatsHubScreen() {
  const { teams, playerStats, matches, currentSeason, leagueName } = useLeague();
  const [activeTab, setActiveTab] = useState<StatTab>('goals');
  
  // H2H State
  const [team1Id, setTeam1Id] = useState<string | null>(null);
  const [team2Id, setTeam2Id] = useState<string | null>(null);

  const getRankedStats = (type: 'goals' | 'assists' | 'cleanSheets') => {
    const stats = playerStats
      .filter(s => s[type] > 0)
      .map(s => {
        const team = teams.find(t => t.players.some(p => p.id === s.playerId));
        const player = team?.players.find(p => p.id === s.playerId);
        return {
          ...s,
          playerName: player?.name || 'Unknown',
          position: player?.position || '',
          teamShort: team?.shortName || '',
          teamColor: team?.logoColor || '#A855F7',
          teamLogoUrl: team?.logoUrl,
          teamId: team?.id
        };
      })
      .sort((a, b) => b[type] - a[type]);
    return stats;
  };

  const goalsRank = useMemo(() => getRankedStats('goals'), [playerStats, teams]);
  const assistsRank = useMemo(() => getRankedStats('assists'), [playerStats, teams]);
  const cleanSheetsRank = useMemo(() => getRankedStats('cleanSheets'), [playerStats, teams]);

  const calculateH2H = () => {
    if (!team1Id || !team2Id) return null;
    
    const relevantMatches = matches.filter(m => 
      m.isCompleted && 
      ((m.homeTeamId === team1Id && m.awayTeamId === team2Id) || 
       (m.homeTeamId === team2Id && m.awayTeamId === team1Id))
    );

    let t1Wins = 0, t2Wins = 0, draws = 0;
    let t1Goals = 0, t2Goals = 0;

    relevantMatches.forEach(m => {
      const isT1Home = m.homeTeamId === team1Id;
      const hScore = m.homeScore || 0;
      const aScore = m.awayScore || 0;

      if (isT1Home) {
        t1Goals += hScore;
        t2Goals += aScore;
        if (hScore > aScore) t1Wins++;
        else if (aScore > hScore) t2Wins++;
        else draws++;
      } else {
        t1Goals += aScore;
        t2Goals += hScore;
        if (aScore > hScore) t1Wins++;
        else if (hScore > aScore) t2Wins++;
        else draws++;
      }
    });

    return { t1Wins, t2Wins, draws, t1Goals, t2Goals, totalMatches: relevantMatches.length, recentMatches: relevantMatches.slice(-3) };
  };

  const h2hData = useMemo(() => calculateH2H(), [team1Id, team2Id, matches]);

  const renderPlayerItem = ({ item, index }: { item: any, index: number }) => (
    <BlurView intensity={60} tint="light" style={styles.statCard}>
        <View style={styles.rankContainer}>
            <Text style={[styles.rankText, index < 3 && styles.topRankText]}>{index + 1}</Text>
        </View>
        <LinearGradient 
            colors={[item.teamColor + '20', 'rgba(255,255,255,0.4)']} 
            style={styles.playerInfo}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
        >
            {item.teamLogoUrl ? (
                <Image source={{ uri: item.teamLogoUrl }} style={styles.teamStripImage} />
            ) : (
                <View style={[styles.teamStrip, { backgroundColor: item.teamColor }]} />
            )}
            <View style={styles.nameSection}>
                <Text style={styles.playerName}>{item.playerName}</Text>
                <Text style={styles.playerSub}>{item.position} • {item.teamShort}</Text>
            </View>
            <View style={styles.statValueBox}>
                <Text style={styles.statValue}>
                    {activeTab === 'goals' ? item.goals : activeTab === 'assists' ? item.assists : item.cleanSheets}
                </Text>
                <Text style={styles.statLabel}>{activeTab.toUpperCase()}</Text>
            </View>
        </LinearGradient>
    </BlurView>
  );

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#E5D9F2', '#F5F0FA']} style={StyleSheet.absoluteFillObject} />
      
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
            <View style={styles.headerSide} />
            <View style={styles.headerCenter}>
                <Text style={styles.headerTitle}>{leagueName} Stats</Text>
                <SeasonSelector />
            </View>
            <View style={styles.headerSide} />
        </View>

        <View style={styles.tabBar}>
            {(['goals', 'assists', 'cleansheets', 'h2h'] as StatTab[]).map(tab => (
                <TouchableOpacity 
                    key={tab} 
                    onPress={() => setActiveTab(tab)}
                    style={[styles.tab, activeTab === tab && styles.activeTab]}
                >
                    <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>
                        {tab === 'cleansheets' ? 'Clean Sheets' : tab === 'h2h' ? 'H2H' : tab.toUpperCase()}
                    </Text>
                </TouchableOpacity>
            ))}
        </View>

        {activeTab !== 'h2h' ? (
            <FlatList
                data={activeTab === 'goals' ? goalsRank : activeTab === 'assists' ? assistsRank : cleanSheetsRank}
                keyExtractor={(item) => item.playerId}
                renderItem={renderPlayerItem}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <IconSymbol name="chart.bar.fill" size={48} color="#D1D5DB" />
                        <Text style={styles.emptyText}>No seasonal stats recorded yet</Text>
                    </View>
                }
            />
        ) : (
            <ScrollView contentContainerStyle={styles.h2hContainer}>
                <Text style={styles.sectionTitle}>Comparative Scouting</Text>
                
                <View style={styles.selectorRow}>
                    <TouchableOpacity 
                        style={[styles.teamPicker, team1Id && { borderColor: teams.find(t => t.id === team1Id)?.logoColor }]}
                        onPress={() => {/* In a real app, open a picker modal */}}
                    >
                        {team1Id ? (
                            <View style={styles.pickerContent}>
                                {teams.find(t => t.id === team1Id)?.logoUrl ? (
                                    <Image source={{ uri: teams.find(t => t.id === team1Id)?.logoUrl }} style={styles.pickerLogo} />
                                ) : (
                                    <View style={[styles.pickerLogo, { backgroundColor: teams.find(t => t.id === team1Id)?.logoColor }]} />
                                )}
                                <Text style={styles.pickerText}>{teams.find(t => t.id === team1Id)?.shortName}</Text>
                            </View>
                        ) : <Text style={styles.pickerPlaceholder}>Select Team</Text>}
                    </TouchableOpacity>

                    <View style={styles.vsCircle}><Text style={styles.vsText}>VS</Text></View>

                    <TouchableOpacity 
                        style={[styles.teamPicker, team2Id && { borderColor: teams.find(t => t.id === team2Id)?.logoColor }]}
                        onPress={() => {/* In a real app, open a picker modal */}}
                    >
                        {team2Id ? (
                            <View style={styles.pickerContent}>
                                {teams.find(t => t.id === team2Id)?.logoUrl ? (
                                    <Image source={{ uri: teams.find(t => t.id === team2Id)?.logoUrl }} style={styles.pickerLogo} />
                                ) : (
                                    <View style={[styles.pickerLogo, { backgroundColor: teams.find(t => t.id === team2Id)?.logoColor }]} />
                                )}
                                <Text style={styles.pickerText}>{teams.find(t => t.id === team2Id)?.shortName}</Text>
                            </View>
                        ) : <Text style={styles.pickerPlaceholder}>Select Team</Text>}
                    </TouchableOpacity>
                </View>

                {/* Team Selector List (Simple version) */}
                {!team1Id || !team2Id ? (
                    <View style={styles.selectionGrid}>
                        {teams.map(team => (
                            <TouchableOpacity 
                                key={team.id}
                                onPress={() => !team1Id ? setTeam1Id(team.id) : team.id !== team1Id && setTeam2Id(team.id)}
                                style={[
                                    styles.gridItem, 
                                    (team1Id === team.id || team2Id === team.id) && styles.gridItemActive
                                ]}
                            >
                                {team.logoUrl ? (
                                    <Image source={{ uri: team.logoUrl }} style={styles.gridLogo} />
                                ) : (
                                    <View style={[styles.gridLogo, { backgroundColor: team.logoColor }]} />
                                )}
                                <Text style={styles.gridText}>{team.shortName}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                ) : (
                    <BlurView intensity={80} tint="light" style={styles.h2hResultCard}>
                        <TouchableOpacity style={styles.resetBtn} onPress={() => {setTeam1Id(null); setTeam2Id(null);}}>
                            <Text style={styles.resetText}>Reset Comparison</Text>
                        </TouchableOpacity>

                        <Text style={styles.h2hTitle}>Seasonal Summary</Text>
                        <View style={styles.statsGrid}>
                             <View style={styles.statBox}>
                                <Text style={styles.statNum}>{h2hData?.t1Wins}</Text>
                                <Text style={styles.statDesc}>{teams.find(t => t.id === team1Id)?.shortName} Wins</Text>
                            </View>
                            <View style={styles.statBox}>
                                <Text style={styles.statNum}>{h2hData?.draws}</Text>
                                <Text style={styles.statDesc}>Draws</Text>
                            </View>
                            <View style={styles.statBox}>
                                <Text style={styles.statNum}>{h2hData?.t2Wins}</Text>
                                <Text style={styles.statDesc}>{teams.find(t => t.id === team1Id)?.shortName} Wins</Text>
                            </View>
                        </View>

                        <View style={styles.goalsRow}>
                            <View style={styles.goalSide}>
                                <Text style={styles.goalNum}>{h2hData?.t1Goals}</Text>
                                <Text style={styles.goalLbl}>Goals Scored</Text>
                            </View>
                            <View style={styles.goalSide}>
                                <Text style={styles.goalNum}>{h2hData?.t2Goals}</Text>
                                <Text style={styles.goalLbl}>Goals Scored</Text>
                            </View>
                        </View>

                        {h2hData && h2hData.totalMatches > 0 && (
                            <View style={styles.recentSection}>
                                <Text style={styles.recentTitle}>Season Results</Text>
                                {h2hData.recentMatches.map(m => (
                                    <View key={m.id} style={styles.recentMatch}>
                                        <Text style={styles.recentMatchText}>
                                            {teams.find(t => t.id === m.homeTeamId)?.shortName} {m.homeScore} : {m.awayScore} {teams.find(t => t.id === m.awayTeamId)?.shortName}
                                        </Text>
                                        <Text style={styles.recentMatchDate}>{m.date}</Text>
                                    </View>
                                ))}
                            </View>
                        )}
                    </BlurView>
                )}
            </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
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
  headerTitle: { fontSize: 18, fontWeight: '900', color: '#1A1A1A', letterSpacing: -0.5 },
  tabBar: { flexDirection: 'row', paddingHorizontal: 20, marginBottom: 15 },
  tab: { marginRight: 20, paddingVertical: 8, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  activeTab: { borderBottomColor: '#A855F7' },
  tabText: { fontSize: 13, fontWeight: '800', color: '#9CA3AF' },
  activeTabText: { color: '#1A1A1A' },
  listContent: { padding: 20 },
  statCard: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, borderRadius: 16, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.4)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },
  rankContainer: { width: 50, alignItems: 'center', justifyContent: 'center' },
  rankText: { fontSize: 18, fontWeight: '800', color: '#9CA3AF' },
  topRankText: { color: '#A855F7' },
  playerInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', padding: 15 },
  teamStrip: { width: 4, height: '100%', borderRadius: 2, marginRight: 15 },
  teamStripImage: { width: 32, height: 32, borderRadius: 16, marginRight: 15 },
  nameSection: { flex: 1 },
  playerName: { fontSize: 16, fontWeight: '700', color: '#1A1A1A' },
  playerSub: { fontSize: 11, fontWeight: '600', color: '#6B7280', marginTop: 2 },
  statValueBox: { alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.6)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  statValue: { fontSize: 16, fontWeight: '800', color: '#1A1A1A' },
  statLabel: { fontSize: 8, fontWeight: '800', color: '#A855F7', marginTop: 1 },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: 100 },
  emptyText: { fontSize: 14, fontWeight: '600', color: '#9CA3AF', marginTop: 15 },
  h2hContainer: { padding: 20 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#1A1A1A', marginBottom: 20 },
  selectorRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 30 },
  teamPicker: { flex: 1, height: 60, borderRadius: 16, borderStyle: 'dashed', borderWidth: 2, borderColor: '#D1D5DB', justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.3)' },
  pickerContent: { flexDirection: 'row', alignItems: 'center' },
  pickerLogo: { width: 24, height: 24, borderRadius: 12, marginRight: 10 },
  pickerText: { fontSize: 14, fontWeight: '800', color: '#1A1A1A' },
  pickerPlaceholder: { fontSize: 12, fontWeight: '700', color: '#9CA3AF' },
  vsCircle: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center', marginHorizontal: 15, elevation: 3, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4 },
  vsText: { fontSize: 10, fontWeight: '900', color: '#A855F7' },
  selectionGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  gridItem: { width: '31%', padding: 15, marginBottom: 12, borderRadius: 16, alignItems: 'center', backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E5E7EB' },
  gridItemActive: { borderColor: '#A855F7', backgroundColor: 'rgba(168, 85, 247, 0.05)' },
  gridLogo: { width: 32, height: 32, borderRadius: 16, marginBottom: 8 },
  gridText: { fontSize: 11, fontWeight: '800', color: '#1A1A1A' },
  h2hResultCard: { padding: 20, borderRadius: 24, overflow: 'hidden' },
  resetBtn: { alignSelf: 'center', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20, backgroundColor: 'rgba(239, 68, 68, 0.1)', marginBottom: 20 },
  resetText: { fontSize: 11, fontWeight: '800', color: '#EF4444' },
  h2hTitle: { fontSize: 14, fontWeight: '800', color: '#6B7280', textAlign: 'center', marginBottom: 15, textTransform: 'uppercase' },
  statsGrid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 30 },
  statBox: { flex: 1, alignItems: 'center' },
  statNum: { fontSize: 24, fontWeight: '900', color: '#1A1A1A' },
  statDesc: { fontSize: 10, fontWeight: '700', color: '#9CA3AF', marginTop: 4, textAlign: 'center' },
  goalsRow: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.05)', paddingTop: 20 },
  goalSide: { flex: 1, alignItems: 'center' },
  goalNum: { fontSize: 18, fontWeight: '800', color: '#A855F7' },
  goalLbl: { fontSize: 10, fontWeight: '700', color: '#6B7280', marginTop: 2 },
  recentSection: { marginTop: 30, paddingTop: 20, borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.05)' },
  recentTitle: { fontSize: 12, fontWeight: '800', color: '#6B7280', marginBottom: 15, textTransform: 'uppercase' },
  recentMatch: { backgroundColor: 'rgba(255,255,255,0.4)', padding: 12, borderRadius: 12, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  recentMatchText: { fontSize: 14, fontWeight: '700', color: '#1A1A1A' },
  recentMatchDate: { fontSize: 10, fontWeight: '600', color: '#9CA3AF' },
});
