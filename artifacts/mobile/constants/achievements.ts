export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string; // MaterialCommunityIcons name
  xpReward: number;
  creditReward: number;
  secret?: boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  // Racing milestones
  { id: 'first_race', title: 'Rookie Driver', description: 'Complete your first race.', icon: 'flag-checkered', xpReward: 100, creditReward: 100 },
  { id: 'first_win', title: 'First Victory', description: 'Win your first race.', icon: 'trophy', xpReward: 300, creditReward: 500 },
  { id: 'podium_3', title: 'Podium Regular', description: 'Finish on the podium 3 times.', icon: 'medal', xpReward: 400, creditReward: 600 },
  { id: 'win_10', title: 'Race Champion', description: 'Win 10 races total.', icon: 'trophy-award', xpReward: 800, creditReward: 1500 },
  { id: 'win_50', title: 'Racing Legend', description: 'Win 50 races total.', icon: 'star-circle', xpReward: 3000, creditReward: 8000 },
  { id: 'races_25', title: 'Road Warrior', description: 'Complete 25 races.', icon: 'road', xpReward: 500, creditReward: 800 },
  { id: 'races_100', title: 'Track Veteran', description: 'Complete 100 races.', icon: 'car-sports', xpReward: 2000, creditReward: 5000 },

  // Speed milestones
  { id: 'speed_200', title: 'Speed Demon', description: 'Reach 200 km/h in a race.', icon: 'speedometer', xpReward: 200, creditReward: 300 },
  { id: 'speed_300', title: 'Hyperspeed', description: 'Reach 300 km/h in a race.', icon: 'speedometer-medium', xpReward: 600, creditReward: 1000 },

  // Drift milestones
  { id: 'first_drift', title: 'Sideways', description: 'Score points in Drift Challenge mode.', icon: 'tire', xpReward: 150, creditReward: 200 },
  { id: 'drift_10k', title: 'Drift King', description: 'Score 10,000 points in a single drift session.', icon: 'fire', xpReward: 500, creditReward: 1000 },
  { id: 'drift_50k', title: 'Drift Legend', description: 'Score 50,000 points in a single drift session.', icon: 'fire-circle', xpReward: 2000, creditReward: 5000 },

  // Drag race milestones
  { id: 'first_drag', title: 'Straight Shooter', description: 'Complete your first drag race.', icon: 'lightning-bolt', xpReward: 150, creditReward: 200 },
  { id: 'drag_sub10', title: 'Quarter Mile King', description: 'Run a sub-10 second quarter mile.', icon: 'timer', xpReward: 600, creditReward: 1000 },

  // Career milestones
  { id: 'career_rookie', title: 'Rookie Complete', description: 'Complete the Rookie Cup.', icon: 'cup', xpReward: 500, creditReward: 1000 },
  { id: 'career_amateur', title: 'Amateur Champion', description: 'Complete the Amateur Cup.', icon: 'cup-outline', xpReward: 1000, creditReward: 2500 },
  { id: 'career_pro', title: 'Pro Driver', description: 'Complete the Pro Cup.', icon: 'trophy-variant', xpReward: 2000, creditReward: 5000 },
  { id: 'career_elite', title: 'Elite Champion', description: 'Complete the Elite Cup.', icon: 'trophy-award', xpReward: 5000, creditReward: 15000 },

  // Car collection
  { id: 'own_3_cars', title: 'Collector', description: 'Own 3 different cars.', icon: 'garage', xpReward: 300, creditReward: 500 },
  { id: 'own_5_cars', title: 'Fleet Owner', description: 'Own 5 different cars.', icon: 'garage-open', xpReward: 700, creditReward: 1500 },
  { id: 'own_all_cars', title: 'Full Garage', description: 'Own every car.', icon: 'garage-alert', xpReward: 5000, creditReward: 20000 },

  // Upgrade milestones
  { id: 'first_upgrade', title: 'Mechanic', description: 'Upgrade a car component for the first time.', icon: 'wrench', xpReward: 100, creditReward: 150 },
  { id: 'max_one_component', title: 'Tuner', description: 'Max out one upgrade on any car.', icon: 'cog', xpReward: 400, creditReward: 600 },
  { id: 'fully_upgrade_car', title: 'Full Build', description: 'Fully upgrade every component on a car.', icon: 'cog-sync', xpReward: 2000, creditReward: 5000 },

  // Level milestones
  { id: 'level_5', title: 'Level 5', description: 'Reach level 5.', icon: 'account-star', xpReward: 0, creditReward: 500 },
  { id: 'level_10', title: 'Level 10', description: 'Reach level 10.', icon: 'account-star-outline', xpReward: 0, creditReward: 2000 },
  { id: 'level_20', title: 'Level 20', description: 'Reach level 20.', icon: 'shield-star', xpReward: 0, creditReward: 10000 },

  // Daily
  { id: 'daily_7', title: 'Weekly Racer', description: 'Claim daily reward 7 days in a row.', icon: 'calendar-check', xpReward: 500, creditReward: 1000 },
  { id: 'daily_30', title: 'Dedicated', description: 'Claim daily reward 30 days in a row.', icon: 'calendar-star', xpReward: 2000, creditReward: 5000 },

  // Special / secret
  { id: 'no_crash_3laps', title: 'Clean Driver', description: 'Complete 3 laps without going off-track.', icon: 'shield-check', xpReward: 300, creditReward: 400, secret: true },
  { id: 'last_to_first', title: 'Comeback Kid', description: 'Start last and finish first.', icon: 'arrow-up-bold-circle', xpReward: 1000, creditReward: 2000, secret: true },
  { id: 'perfect_lap', title: 'Perfect Lap', description: 'Beat the track record by 5 seconds.', icon: 'star-four-points', xpReward: 800, creditReward: 1500, secret: true },
];

export function getAchievementById(id: string): AchievementDef | undefined {
  return ACHIEVEMENTS.find(a => a.id === id);
}
