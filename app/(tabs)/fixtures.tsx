import { StyleSheet, View, Text, ScrollView, TouchableOpacity, Dimensions, Modal, TextInput, KeyboardAvoidingView, Platform, Animated } from 'react-native';
import { useLeague } from '@/src/context/LeagueContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useRouter } from 'expo-router';

import { Match } from '@/src/utils/fixtureGenerator';
import { useState, useRef, useEffect } from 'react';
import { Image } from 'expo-image';
import { SeasonSelector } from '@/src/components/SeasonSelector';

const { width } = Dimensions.get('window');

// Convert 24h time string ("16:45") → 12h AM/PM ("4:45 PM")
const formatTime = (time: string): string => {
  if (!time) return '';
  const [hourStr, minuteStr] = time.split(':');
  const hour = parseInt(hourStr, 10);
  if (isNaN(hour)) return time;
  const minute = minuteStr || '00';
  const period = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${minute} ${period}`;
};

export default function FixturesScreen() {
  const { matches, teams, currentMatchweek, simulateMatchweek, resetSeason, updateMatchScore, updateMatchSchedule, leagueName, totalMatchweeks, viewedSeasonId } = useLeague();
  const router = useRouter();
  
  const isViewingHistory = viewedSeasonId !== null;
  
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [tempHomeScore, setTempHomeScore] = useState('');
  const [tempAwayScore, setTempAwayScore] = useState('');
  const [tempDate, setTempDate] = useState('');
  const [tempTime, setTempTime] = useState('');
  const [tempStadium, setTempStadium] = useState('');
  const [selScorers, setSelScorers] = useState<string[]>([]);
  const [selAssisters, setSelAssisters] = useState<string[]>([]);

  // Animation Refs setup for staggered entrance
  const fadeAnims = useRef<Animated.Value[]>([]).current;
  const slideAnims = useRef<Animated.Value[]>([]).current;

  const [selectedWeek, setSelectedWeek] = useState<number>(currentMatchweek || 1);
  const [isWeekPickerOpen, setIsWeekPickerOpen] = useState(false);

  // Sync selectedWeek with currentMatchweek when it initially loads
  useEffect(() => {
    if (currentMatchweek) {
      setSelectedWeek(currentMatchweek);
    }
  }, [currentMatchweek]);

  const currentWeekMatches = matches.filter(m => m.matchweek === selectedWeek);
  const isSeasonOver = currentMatchweek > totalMatchweeks;

  // Initialize animated values based on matches length
  useEffect(() => {
    // Fill refs arrays if needed
    while (fadeAnims.length < currentWeekMatches.length) {
      fadeAnims.push(new Animated.Value(0));
      slideAnims.push(new Animated.Value(20));
    }
  }, [currentWeekMatches.length]);

  useEffect(() => {
    // Reset and animate
    fadeAnims.forEach(anim => anim.setValue(0));
    slideAnims.forEach(anim => anim.setValue(20));
    
    const animations = currentWeekMatches.map((_, i) => {
      return Animated.parallel([
        Animated.timing(fadeAnims[i], {
          toValue: 1,
          duration: 400,
          delay: i * 100, // Stagger effect
          useNativeDriver: true,
        }),
        Animated.timing(slideAnims[i], {
          toValue: 0,
          duration: 400,
          delay: i * 100, // Stagger effect
          useNativeDriver: true,
        })
      ]);
    });

    Animated.parallel(animations).start();
  }, [selectedWeek, currentWeekMatches.length]);

  const handleSimulate = () => {
     if (!isSeasonOver) {
         simulateMatchweek(currentMatchweek);
     }
  };

    const openScoreModal = (match: Match) => {
        setSelectedMatch(match);
        setTempHomeScore(match.homeScore !== null ? match.homeScore.toString() : '');
        setTempAwayScore(match.awayScore !== null ? match.awayScore.toString() : '');
        setTempTime(match.time);
        setTempStadium(match.stadium);
        setSelScorers(match.scorers || []);
        setSelAssisters(match.assisters || []);
    };

  const saveManualScore = () => {
      if (selectedMatch) {
          updateMatchSchedule(selectedMatch.id, tempDate, tempTime, tempStadium);
          if (tempHomeScore !== '' && tempAwayScore !== '') {
              updateMatchScore(selectedMatch.id, parseInt(tempHomeScore), parseInt(tempAwayScore), selScorers, selAssisters);
          }
          setSelectedMatch(null);
          setSelScorers([]);
          setSelAssisters([]);
      }
  };

  const navigateToTeam = (teamId?: string) => {
      if (teamId) {
          router.push(`/team/${teamId}`);
      }
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#EFE7F6', '#F8F5FB']}
        style={StyleSheet.absoluteFillObject}
      />
      
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
            <View style={styles.headerSide} />
            <View style={styles.headerCenter}>
                <Text style={styles.title} numberOfLines={1}>{leagueName}</Text>
                <SeasonSelector />
            </View>
            <TouchableOpacity style={styles.headerSide}>
                <IconSymbol name="star.fill" size={22} color="#1A1A1A" />
            </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            
            {/* Live Match Hero Banner */}
            {!isSeasonOver && currentWeekMatches.length > 0 && (
                <View style={styles.heroContainer}>
                    <LinearGradient
                        colors={['#B566FF', '#A855F7']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.heroGradient}
                    >
                        {(() => {
                            const featuredMatch = currentWeekMatches[0];
                            const homeTeam = teams.find(t => t.id === featuredMatch.homeTeamId);
                            const awayTeam = teams.find(t => t.id === featuredMatch.awayTeamId);

                            return (
                                <>
                                    <View style={styles.heroHeader}>
                                        {!featuredMatch.isCompleted && (
                                            <View style={styles.liveBadge}>
                                                <View style={styles.liveDot} />
                                                <Text style={styles.liveText}>Live</Text>
                                            </View>
                                        )}
                                    </View>

                                    {/* Centered Score Area */}
                                    <View style={styles.heroScoreArea}>
                                        <TouchableOpacity 
                                            style={styles.heroTeam} 
                                            onPress={() => navigateToTeam(homeTeam?.id)}
                                        >
                                            {homeTeam?.logoUrl ? (
                                                <Image source={{ uri: homeTeam.logoUrl }} style={styles.heroLogo} />
                                            ) : (
                                                <View style={[styles.heroLogo, { backgroundColor: homeTeam?.logoColor || '#D91E18' }]} />
                                            )}
                                            <Text style={styles.heroTeamName} numberOfLines={1}>{homeTeam?.shortName}</Text>
                                        </TouchableOpacity>

                                        <View style={styles.heroScoreCenter}>
                                             <Text style={styles.heroScoreText}>
                                                {featuredMatch.isCompleted ? `${featuredMatch.homeScore} : ${featuredMatch.awayScore}` : 'VS'}
                                            </Text>
                                            <Text style={styles.heroTimeText}>
                                                {featuredMatch.isCompleted ? `FT • ${featuredMatch.date}` : formatTime(featuredMatch.time)}
                                            </Text>
                                        </View>

                                        <TouchableOpacity 
                                            style={styles.heroTeam}
                                            onPress={() => navigateToTeam(awayTeam?.id)}
                                        >
                                            {awayTeam?.logoUrl ? (
                                                <Image source={{ uri: awayTeam.logoUrl }} style={styles.heroLogo} />
                                            ) : (
                                                <View style={[styles.heroLogo, { backgroundColor: awayTeam?.logoColor || '#1E253C' }]} />
                                            )}
                                            <Text style={styles.heroTeamName} numberOfLines={1}>{awayTeam?.shortName}</Text>
                                        </TouchableOpacity>
                                    </View>
                                </>
                            );
                        })()}

                        {/* Odds/Events area mockup */}
                        <View style={styles.heroFooter}>
                            <View style={styles.oddsPill}><Text style={styles.oddsText}>1.32</Text></View>
                            <View style={styles.oddsPill}><Text style={styles.oddsText}>X 1.32</Text></View>
                            <View style={styles.oddsPill}><Text style={styles.oddsText}>2 3.64</Text></View>
                        </View>
                    </LinearGradient>
                </View>
            )}

            {/* List of matches */}
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Season Fixtures</Text>
                <TouchableOpacity 
                    style={styles.weekSelectorTrigger} 
                    onPress={() => setIsWeekPickerOpen(true)}
                    activeOpacity={0.7}
                >
                    <Text style={styles.sectionSubtitle}>Matchweek {selectedWeek}</Text>
                    <IconSymbol name="chevron.down" size={12} color="#A855F7" style={{ marginLeft: 4 }} />
                </TouchableOpacity>
            </View>

            <View style={styles.matchList}>
                {currentWeekMatches.map((match, index) => {
                    const homeTeam = teams.find(t => t.id === match.homeTeamId);
                    const awayTeam = teams.find(t => t.id === match.awayTeamId);
                    
                    const fade = fadeAnims[index] || new Animated.Value(1);
                    const slide = slideAnims[index] || new Animated.Value(0);

                    return (
                        <Animated.View 
                            key={match.id} 
                            style={[
                                styles.matchCardContainer, 
                                { 
                                    opacity: fade, 
                                    transform: [{ translateY: slide }],
                                }
                            ]}
                        >
                        <View style={styles.matchCard}>
                            <View style={styles.matchMainContent}>
                                <TouchableOpacity 
                                    style={styles.teamSection}
                                    onPress={() => navigateToTeam(homeTeam?.id)}
                                >
                                    {homeTeam?.logoUrl ? (
                                        <Image source={{ uri: homeTeam.logoUrl }} style={styles.matchLogoImage} contentFit="contain" />
                                    ) : (
                                        <View style={[styles.colorBadge, { backgroundColor: homeTeam?.logoColor || '#D91E18' }]} />
                                    )}
                                    <Text style={styles.teamName} numberOfLines={1}>{homeTeam?.name}</Text>
                                </TouchableOpacity>

                                  <TouchableOpacity 
                                     style={styles.scoreSection}
                                     onPress={() => null}
                                     activeOpacity={1}
                                 >
                                     {match.isCompleted ? (
                                         <View style={styles.scoreBoxActive}>
                                             <Text style={styles.scoreTextActive}>{match.homeScore} - {match.awayScore}</Text>
                                         </View>
                                     ) : (
                                          <View style={styles.vsContainer}>
                                             <View style={styles.vsPill}>
                                                 <Text style={styles.vsText}>VS</Text>
                                             </View>
                                             <Text style={[styles.timeTextBold, { fontSize: 13 }]}>{formatTime(match.time)}</Text>
                                         </View>
                                     )}
                                 </TouchableOpacity>

                                <TouchableOpacity 
                                    style={[styles.teamSection, styles.teamSectionReverse]}
                                    onPress={() => navigateToTeam(awayTeam?.id)}
                                >
                                    {awayTeam?.logoUrl ? (
                                        <Image source={{ uri: awayTeam.logoUrl }} style={styles.matchLogoImage} contentFit="contain" />
                                    ) : (
                                        <View style={[styles.colorBadge, { backgroundColor: awayTeam?.logoColor || '#1E253C' }]} />
                                    )}
                                    <Text style={[styles.teamName, styles.teamNameReverse]} numberOfLines={1}>{awayTeam?.name}</Text>
                                </TouchableOpacity>
                            </View>
                            
                            {match.isCompleted && ((match.scorers?.length || 0) > 0 || (match.assisters?.length || 0) > 0) && (
                                <View style={styles.matchEvents}>
                                    <View style={styles.eventColumn}>
                                        {/* Home Team Scorers */}
                                        {match.scorers?.filter(id => homeTeam?.players.some(p => p.id === id)).map((id, idx) => (
                                            <Text key={`g-h-${id}-${idx}`} style={styles.eventText}>⚽ {homeTeam?.players.find(p => p.id === id)?.name}</Text>
                                        ))}
                                        {/* Home Team Assisters */}
                                        {match.assisters?.filter(id => homeTeam?.players.some(p => p.id === id)).map((id, idx) => (
                                            <Text key={`a-h-${id}-${idx}`} style={[styles.eventText, { color: '#6B7280', fontSize: 10 }]}>👟 {homeTeam?.players.find(p => p.id === id)?.name}</Text>
                                        ))}
                                    </View>
                                    <View style={styles.eventSpacer} />
                                    <View style={styles.eventColumn}>
                                        {/* Away Team Scorers */}
                                        {match.scorers?.filter(id => awayTeam?.players.some(p => p.id === id)).map((id, idx) => (
                                            <Text key={`g-a-${id}-${idx}`} style={[styles.eventText, { textAlign: 'right' }]}>{awayTeam?.players.find(p => p.id === id)?.name} ⚽</Text>
                                        ))}
                                        {/* Away Team Assisters */}
                                        {match.assisters?.filter(id => awayTeam?.players.some(p => p.id === id)).map((id, idx) => (
                                            <Text key={`a-a-${id}-${idx}`} style={[styles.eventText, { textAlign: 'right', color: '#6B7280', fontSize: 10 }]}>{awayTeam?.players.find(p => p.id === id)?.name} 👟</Text>
                                        ))}
                                    </View>
                                </View>
                            )}
                            
                            <View style={styles.matchCardTop}>
                                {match.isCompleted ? (
                                    <Text style={styles.stadiumText}>
                                        {match.date} • {match.stadium.toUpperCase()}
                                    </Text>
                                ) : (
                                    <>
                                        <View style={styles.matchMetaRow}>
                                            {match.date ? (
                                                <View style={styles.metaChip}>
                                                    <Text style={styles.metaChipText}>📅 {match.date}</Text>
                                                </View>
                                            ) : null}
                                            {match.time ? (
                                                <View style={[styles.metaChip, styles.metaChipHighlight]}>
                                                    <Text style={[styles.metaChipText, styles.metaChipTextHighlight]}>
                                                        🕐 {formatTime(match.time)}
                                                    </Text>
                                                </View>
                                            ) : null}
                                        </View>
                                        {match.stadium ? (
                                            <Text style={styles.stadiumText}>{match.stadium.toUpperCase()}</Text>
                                        ) : null}
                                    </>
                                )}
                            </View>
                        </View>
                        </Animated.View>
                    );
                })}
            </View>
        </ScrollView>
        
        {/* Floating Action footer overriding tabs visually */}
         {false && !isViewingHistory && (
            <View style={styles.footerContainer}>
               <BlurView intensity={100} tint="default" style={styles.floatingButton}>
                 {isSeasonOver ? (
                    <TouchableOpacity style={styles.buttonInner} onPress={resetSeason}>
                        <Text style={styles.buttonText}>Restart</Text>
                    </TouchableOpacity>
                 ) : (
                    <TouchableOpacity style={styles.buttonInner} onPress={handleSimulate}>
                        <Text style={styles.buttonText}>Simulate Week</Text>
                    </TouchableOpacity>
                 )}
               </BlurView>
            </View>
         )}

        {/* Matchweek Selector Modal */}
        <Modal
            visible={isWeekPickerOpen}
            transparent={true}
            animationType="slide"
            onRequestClose={() => setIsWeekPickerOpen(false)}
        >
            <View style={styles.pickerOverlay}>
                <View style={styles.pickerContainer}>
                    <View style={styles.pickerHeader}>
                        <Text style={styles.pickerTitle}>Select Matchweek</Text>
                        <TouchableOpacity onPress={() => setIsWeekPickerOpen(false)}>
                            <IconSymbol name="xmark" size={20} color="#1A1A1A" />
                        </TouchableOpacity>
                    </View>
                    <ScrollView 
                        showsVerticalScrollIndicator={false} 
                        contentContainerStyle={styles.pickerScroll}
                    >
                        {Array.from({ length: totalMatchweeks || 38 }, (_, i) => i + 1).map((week) => (
                            <TouchableOpacity 
                                key={week} 
                                style={[
                                    styles.pickerItem,
                                    selectedWeek === week && styles.pickerItemActive
                                ]}
                                onPress={() => {
                                    setSelectedWeek(week);
                                    setIsWeekPickerOpen(false);
                                }}
                            >
                                <Text style={[
                                    styles.pickerItemText,
                                    selectedWeek === week && styles.pickerItemTextActive
                                ]}>
                                    MW{week} {week === currentMatchweek ? '(Live)' : ''}
                                </Text>
                                {selectedWeek === week && (
                                    <View style={styles.pickerIndicator} />
                                )}
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>
            </View>
        </Modal>

        {/* Manual Score Modal */}
        {selectedMatch && (
            <Modal
                transparent={true}
                visible={!!selectedMatch}
                animationType="fade"
                onRequestClose={() => setSelectedMatch(null)}
            >
                <KeyboardAvoidingView 
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={styles.modalOverlay}
                >
                    <View style={styles.modalContainer}>
                        <View style={styles.modalHeader}>
                            <View>
                                <Text style={styles.modalTitle}>Match Management</Text>
                                <Text style={styles.modalSubtitle}>Update schedule and result</Text>
                            </View>
                            <TouchableOpacity onPress={() => setSelectedMatch(null)}>
                                <IconSymbol name="xmark" size={24} color="#1A1A1A" />
                            </TouchableOpacity>
                        </View>
                        
                        {/* Schedule Section */}
                        <View style={styles.modalSchedule}>
                            <View style={styles.scheduleInputWrapper}>
                                <Text style={styles.inputLabel}>Date (DD MMM)</Text>
                                <TextInput
                                    style={styles.modalSmallInput}
                                    value={tempDate}
                                    onChangeText={setTempDate}
                                    placeholder="12 Aug"
                                />
                            </View>
                            <View style={styles.scheduleInputWrapper}>
                                <Text style={styles.inputLabel}>Time (HH:MM)</Text>
                                <TextInput
                                    style={styles.modalSmallInput}
                                    value={tempTime}
                                    onChangeText={setTempTime}
                                    placeholder="15:00"
                                />
                            </View>
                        </View>
                        
                        <View style={{ marginBottom: 20 }}>
                            <Text style={styles.inputLabel}>Stadium</Text>
                            <TextInput
                                style={styles.modalSmallInput}
                                value={tempStadium}
                                onChangeText={setTempStadium}
                                placeholder="Stadium Name"
                            />
                        </View>
                        
                        <View style={styles.modalBody}>
                           <View style={styles.inputColumn}>
                               <Text style={styles.modalTeamName}>{teams.find(t => t.id === selectedMatch.homeTeamId)?.name}</Text>
                               <TextInput
                                   style={styles.scoreInput}
                                   keyboardType="number-pad"
                                   maxLength={2}
                                   value={tempHomeScore}
                                   onChangeText={setTempHomeScore}
                                   placeholder="0"
                               />
                           </View>

                           <Text style={styles.modalVs}>vs</Text>

                           <View style={styles.inputColumn}>
                               <Text style={styles.modalTeamName}>{teams.find(t => t.id === selectedMatch.awayTeamId)?.name}</Text>
                               <TextInput
                                   style={styles.scoreInput}
                                   keyboardType="number-pad"
                                   maxLength={2}
                                   value={tempAwayScore}
                                   onChangeText={setTempAwayScore}
                                   placeholder="0"
                               />
                           </View>
                        </View>

                        {/* Player Selection in Modal */}
                        <Text style={styles.modalSubTitleThin}>Tag Goal Scorers & Assisters</Text>
                        <View style={styles.modalStatPickers}>
                            {[teams.find(t => t.id === selectedMatch.homeTeamId), teams.find(t => t.id === selectedMatch.awayTeamId)].filter(Boolean).map(team => (
                                <View key={team!.id} style={styles.modalPickerCol}>
                                    <Text style={styles.modalPickerLabel}>{team!.shortName}</Text>
                                    <ScrollView style={styles.modalSquadScroll} nestedScrollEnabled>
                                        {team!.players.map(player => {
                                            const sCount = selScorers.filter(id => id === player.id).length;
                                            const aCount = selAssisters.filter(id => id === player.id).length;
                                            return (
                                                <View key={player.id} style={styles.modalPlayerRow}>
                                                    <Text style={styles.modalPlayerName} numberOfLines={1}>{player.name}</Text>
                                                    <View style={styles.modalStatBtns}>
                                                        <TouchableOpacity 
                                                            onPress={() => setSelScorers([...selScorers, player.id])}
                                                            style={[styles.mStatBtn, sCount > 0 && styles.mStatBtnGActive]}
                                                        >
                                                            <Text style={styles.mStatBtnText}>G{sCount > 0 ? ` ${sCount}` : ''}</Text>
                                                        </TouchableOpacity>
                                                        <TouchableOpacity 
                                                            onPress={() => setSelAssisters([...selAssisters, player.id])}
                                                            style={[styles.mStatBtn, sCount > 0 && styles.mStatBtnAActive]}
                                                        >
                                                            <Text style={styles.mStatBtnText}>A{aCount > 0 ? ` ${aCount}` : ''}</Text>
                                                        </TouchableOpacity>
                                                        {(sCount > 0 || aCount > 0) && (
                                                            <TouchableOpacity onPress={() => {
                                                                setSelScorers(selScorers.filter(id => id !== player.id));
                                                                setSelAssisters(selAssisters.filter(id => id !== player.id));
                                                            }}>
                                                                <IconSymbol name="xmark" size={12} color="#EF4444" />
                                                            </TouchableOpacity>
                                                        )}
                                                    </View>
                                                </View>
                                            );
                                        })}
                                    </ScrollView>
                                </View>
                            ))}
                        </View>

                        <TouchableOpacity style={styles.saveButton} onPress={saveManualScore}>
                            <Text style={styles.saveButtonText}>Save Match Info</Text>
                        </TouchableOpacity>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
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
  headerSide: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  headerCenter: { flex: 1, alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '900', color: '#1A1A1A', letterSpacing: -0.5 },
  scrollContent: { paddingBottom: 100 },
  
  // Hero Section
  heroContainer: {
     marginHorizontal: 20,
     marginTop: 10,
     borderRadius: 30, // More rounded like screenshot
     overflow: 'hidden',
     elevation: 8,
     shadowColor: '#A855F7',
     shadowOffset: { width: 0, height: 8 },
     shadowOpacity: 0.2,
     shadowRadius: 15,
  },
  heroGradient: { padding: 25 },
  heroHeader: { alignItems: 'center', marginBottom: 15 },
  liveBadge: {
      flexDirection: 'row',
      backgroundColor: '#EF4444',
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
      alignItems: 'center'
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#FFF', marginRight: 4 },
  liveText: { color: '#FFF', fontSize: 10, fontWeight: '700' },
  
  heroScoreArea: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 15,
  },
  heroTeam: { alignItems: 'center', width: 80 },
  heroLogo: { width: 60, height: 60, borderRadius: 30, marginBottom: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 5 },
  heroTeamName: { color: '#FFF', fontSize: 15, fontWeight: '700', textAlign: 'center', letterSpacing: 0.5 },
  
  heroScoreCenter: { alignItems: 'center' },
  heroScoreText: { color: '#FFF', fontSize: 40, fontWeight: '800', letterSpacing: 4 },
  heroTimeText: { color: 'rgba(255,255,255,0.7)', fontSize: 13, marginTop: 4, fontWeight: '600' },
  
  heroFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 25,
      paddingHorizontal: 5,
  },
  oddsPill: {
      backgroundColor: 'rgba(255,255,255,0.2)',
      paddingVertical: 10,
      paddingHorizontal: 18,
      borderRadius: 20,
  },
  oddsText: { color: '#FFF', fontWeight: '800', fontSize: 13 },

  // Matches Section
  sectionHeader: { marginTop: 30, paddingHorizontal: 20, marginBottom: 16 },
  sectionTitle: { fontSize: 20, fontWeight: '800', color: '#1A1A1A' },
  sectionSubtitle: { fontSize: 13, fontWeight: '700', color: '#A855F7', marginTop: 4 },
  
  matchList: { paddingHorizontal: 20 },
  matchCardContainer: {
      borderRadius: 24,
      marginBottom: 15,
      backgroundColor: '#FFFFFF',
      elevation: 3,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.05,
      shadowRadius: 15,
  },
   matchCard: {
       padding: 20,
   },
  teamSection: { flex: 1, alignItems: 'center' },
  teamSectionReverse: { alignItems: 'center' },
  colorBadge: { width: 50, height: 50, borderRadius: 25, marginBottom: 12 },
  matchLogoImage: { width: 50, height: 50, marginBottom: 12 },
  teamName: { fontSize: 13, fontWeight: '800', color: '#1A1A1A', textAlign: 'center' },
  teamNameReverse: { textAlign: 'center' },

  scoreSection: { width: 90, alignItems: 'center', justifyContent: 'center' },
  scoreBoxActive: { backgroundColor: '#B566FF', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 16 },
  scoreTextActive: { color: '#FFF', fontSize: 15, fontWeight: '800' },
  vsContainer: { alignItems: 'center' },
  vsPill: { 
      backgroundColor: 'rgba(168, 85, 247, 0.1)', 
      paddingHorizontal: 12, 
      paddingVertical: 4, 
      borderRadius: 12, 
      marginBottom: 4,
  },
  vsText: { color: '#A855F7', fontSize: 12, fontWeight: '800' },
  timeTextBold: { fontSize: 16, fontWeight: '800', color: '#1A1A1A' },

  // Match Events
  matchEvents: { marginTop: 15, paddingTop: 15, flexDirection: 'row', justifyContent: 'space-between' },
  eventColumn: { flex: 1 },
  eventSpacer: { width: 10 },
  eventText: { fontSize: 11, fontWeight: '700', color: '#4B5563', marginBottom: 6 },
  
  // Stadium
  matchCardTop: { alignItems: 'center', justifyContent: 'center', marginTop: 15, paddingTop: 15, borderTopWidth: 1, borderTopColor: '#F3F4F6', gap: 8 },
  stadiumText: { fontSize: 11, fontWeight: '800', color: '#6B7280', textTransform: 'uppercase', letterSpacing: 1 },
  matchMainContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },

  // Date / Time meta chips
  matchMetaRow: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  metaChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F3F4F6', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  metaChipText: { fontSize: 11, fontWeight: '700', color: '#6B7280' },
  metaChipHighlight: { backgroundColor: 'rgba(168, 85, 247, 0.1)' },
  metaChipTextHighlight: { color: '#A855F7' },

  // Footer Button
  footerContainer: {
      position: 'absolute',
      bottom: 25,
      left: 20,
      right: 20,
  },
  floatingButton: {
      borderRadius: 30,
      overflow: 'hidden',
  },
  buttonInner: {
      backgroundColor: 'rgba(168, 85, 247, 0.95)',
      paddingVertical: 16,
      alignItems: 'center',
  },
  buttonText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  
  // Modal Styles
  modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.4)',
      justifyContent: 'center',
      alignItems: 'center',
  },
  modalContainer: {
      width: '85%',
      backgroundColor: '#FFF',
      borderRadius: 24,
      padding: 24,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.15,
      shadowRadius: 20,
      elevation: 5,
  },
  modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 20,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#1A1A1A' },
  modalBody: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 30,
  },
  inputColumn: { flex: 1, alignItems: 'center' },
  modalTeamName: { fontSize: 14, fontWeight: '600', color: '#4B5563', marginBottom: 12, textAlign: 'center' },
  scoreInput: {
      backgroundColor: '#F3F4F6',
      width: 64,
      height: 64,
      borderRadius: 16,
      fontSize: 28,
      fontWeight: '800',
      color: '#A855F7',
      textAlign: 'center',
      borderWidth: 2,
      borderColor: '#E5E7EB',
  },
  modalVs: { fontSize: 16, fontWeight: '700', color: '#9CA3AF', paddingHorizontal: 10 },
  saveButton: {
      backgroundColor: '#A855F7',
      paddingVertical: 16,
      borderRadius: 16,
      alignItems: 'center',
  },
  saveButtonText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  modalSubtitle: { fontSize: 12, color: '#6B7280', marginTop: 2 },
  modalSchedule: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, gap: 12 },
  scheduleInputWrapper: { flex: 1 },
  inputLabel: { fontSize: 11, fontWeight: '700', color: '#6B7280', marginBottom: 4, textTransform: 'uppercase' },
  modalSmallInput: { 
      backgroundColor: '#F3F4F6', 
      borderRadius: 12, 
      paddingHorizontal: 15, 
      paddingVertical: 10, 
      fontSize: 14, 
      fontWeight: '600', 
      color: '#1A1A1A',
      borderWidth: 1,
      borderColor: '#E5E7EB'
  },
  modalSubTitleThin: { fontSize: 12, fontWeight: '800', color: '#9CA3AF', marginBottom: 10, textTransform: 'uppercase', textAlign: 'center' },
  modalStatPickers: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 25 },
  modalPickerCol: { width: '48%' },
  modalPickerLabel: { fontSize: 10, fontWeight: '800', color: '#A855F7', marginBottom: 8 },
  modalSquadScroll: { maxHeight: 120 },
  modalPlayerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.05)' },
  modalPlayerName: { fontSize: 11, fontWeight: '600', color: '#1A1A1A', flex: 1 },
  modalStatBtns: { flexDirection: 'row', alignItems: 'center' },
  mStatBtn: { backgroundColor: '#F3F4F6', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginRight: 2 },
  mStatBtnGActive: { backgroundColor: '#FEE2E2' },
  mStatBtnAActive: { backgroundColor: '#E0E7FF' },
  mStatBtnText: { fontSize: 9, fontWeight: '800', color: '#4B5563' },

  // Week Picker Styles
  weekSelectorTrigger: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 4,
  },
  pickerOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'flex-end',
  },
  pickerContainer: {
      backgroundColor: '#FFF',
      borderTopLeftRadius: 32,
      borderTopRightRadius: 32,
      height: Dimensions.get('window').height * 0.6,
      paddingTop: 20,
  },
  pickerHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 25,
      paddingBottom: 20,
      borderBottomWidth: 1,
      borderBottomColor: '#F3F4F6',
  },
  pickerTitle: {
      fontSize: 20,
      fontWeight: '800',
      color: '#1A1A1A',
  },
  pickerScroll: {
      paddingHorizontal: 20,
      paddingVertical: 15,
  },
  pickerItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 16,
      paddingHorizontal: 15,
      borderRadius: 16,
      marginBottom: 8,
  },
  pickerItemActive: {
      backgroundColor: 'rgba(168, 85, 247, 0.08)',
  },
  pickerItemText: {
      fontSize: 16,
      fontWeight: '600',
      color: '#4B5563',
  },
  pickerItemTextActive: {
      color: '#A855F7',
      fontWeight: '800',
  },
  pickerIndicator: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: '#A855F7',
  },
});
