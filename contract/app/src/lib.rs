#![no_std]

use core::cell::RefCell;
use core::cmp::Ordering;
use sails_rs::collections::{BTreeMap, BTreeSet, VecDeque};
use sails_rs::prelude::*;
use sails_rs::Syscall;

pub const MAX_PLAYERS: usize = 2000;
pub const MAX_RUNS_PER_PLAYER: usize = 20;
pub const MAX_LEADERBOARD: usize = 100;
pub const MAX_SESSION_IDS: usize = 4096;
pub const MAX_RECENT_GLOBAL_RUNS: usize = 100;
pub const MAX_STRING_LEN: usize = 64;

const ADJECTIVES: [&str; 16] = [
    "Neon", "Cyber", "Chrome", "Shadow", "Volt", "Cryo", "Pyro", "Aether",
    "Razor", "Ghost", "Pixel", "Nova", "Hyper", "Synth", "Plasma", "Iron",
];

const NOUNS: [&str; 12] = [
    "Ronin", "Blade", "Drifter", "Samurai", "Phantom", "Runner",
    "Striker", "Reaper", "Kitsune", "Viper", "Valkyrie", "Shogun",
];

#[sails_rs::sails_type]
#[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Debug)]
pub enum Affinity {
    Fire,
    Ice,
    Earth,
    Wind,
}

impl Affinity {
    fn as_index(self) -> usize {
        match self {
            Affinity::Fire => 0,
            Affinity::Ice => 1,
            Affinity::Earth => 2,
            Affinity::Wind => 3,
        }
    }
}

#[sails_rs::sails_type]
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Rank {
    StreetRunner,
    AetherAdept,
    BladeMaster,
    CyberLegend,
}

impl Rank {
    pub fn from_distance(dist_m: u32) -> Self {
        if dist_m > 3000 {
            Rank::CyberLegend
        } else if dist_m > 1500 {
            Rank::BladeMaster
        } else if dist_m > 500 {
            Rank::AetherAdept
        } else {
            Rank::StreetRunner
        }
    }
}

#[sails_rs::sails_type]
#[derive(Clone, Copy, PartialEq, Eq, Default, Debug)]
pub struct KillsByType {
    pub beetle: u32,
    pub wasp: u32,
    pub wizard: u32,
    pub golem: u32,
}

impl KillsByType {
    pub fn total(&self) -> u32 {
        self.beetle
            .saturating_add(self.wasp)
            .saturating_add(self.wizard)
            .saturating_add(self.golem)
    }
}

#[sails_rs::sails_type]
#[derive(Clone, Copy, PartialEq, Eq, Default, Debug)]
pub struct SpellsCastByType {
    pub fire: u32,
    pub ice: u32,
    pub earth: u32,
    pub wind: u32,
    pub volt: u32,
    pub cryo: u32,
}

#[sails_rs::sails_type]
#[derive(Clone, PartialEq, Eq, Debug)]
pub struct RunInput {
    pub affinity: Affinity,
    pub distance_m: u32,
    pub wave: u32,
    pub rank: Rank,
    pub duration_ms: u64,
    pub biome_reached: u8,
    pub kills_by_type: KillsByType,
    pub spells_cast_by_type: SpellsCastByType,
    pub max_kick_combo: u8,
    pub damage_taken: u32,
    pub death_cause: String,
    pub event_log_hash: [u8; 32],
}

#[sails_rs::sails_type]
#[derive(Clone, PartialEq, Eq, Debug)]
pub struct RunRecord {
    pub session_id: String,
    pub affinity: Affinity,
    pub distance_m: u32,
    pub wave: u32,
    pub rank: Rank,
    pub duration_ms: u64,
    pub biome_reached: u8,
    pub kills_by_type: KillsByType,
    pub spells_cast_by_type: SpellsCastByType,
    pub max_kick_combo: u8,
    pub damage_taken: u32,
    pub death_cause: String,
    pub event_log_hash: [u8; 32],
    pub submitted_at: u64,
    pub seq: u64,
}

#[sails_rs::sails_type]
#[derive(Clone, PartialEq, Eq, Debug)]
pub struct PlayerProfile {
    pub player: ActorId,
    pub name: String,
    pub total_runs: u32,
    pub best_distance: u32,
    pub best_wave: u32,
    pub total_kills: u32,
    pub favorite_affinity: Affinity,
    pub registered_at: u64,
}

#[sails_rs::sails_type]
#[derive(Clone, PartialEq, Eq, Debug)]
pub struct LeaderboardEntry {
    pub player: ActorId,
    pub name: String,
    pub affinity: Affinity,
    pub distance_m: u32,
    pub wave: u32,
    pub rank: Rank,
    pub submitted_at: u64,
    pub seq: u64,
}

#[sails_rs::sails_type]
#[derive(Clone, PartialEq, Eq, Debug)]
pub struct LeaderboardPage {
    pub entries: Vec<LeaderboardEntry>,
    pub total: u32,
}

#[sails_rs::sails_type]
#[derive(Clone, PartialEq, Eq, Debug)]
pub struct PlayerRunsPage {
    pub runs: Vec<RunRecord>,
    pub total: u32,
}

#[sails_rs::sails_type]
#[derive(Clone, PartialEq, Eq, Debug)]
pub struct GlobalRunSummary {
    pub player: ActorId,
    pub name: String,
    pub run: RunRecord,
}

#[sails_rs::sails_type]
#[derive(Clone, PartialEq, Eq, Debug)]
pub struct GlobalStatsPage {
    pub total_players: u32,
    pub total_runs: u64,
    pub total_kills: u64,
    pub best_distance: u32,
    pub top_player_name: Option<String>,
    pub paused: bool,
    pub admin: ActorId,
    pub operator: ActorId,
    pub recent_runs: Vec<GlobalRunSummary>,
    pub total_recent: u32,
}

#[sails_rs::sails_type]
#[derive(Clone, PartialEq, Eq, Debug)]
pub enum ContractError {
    Unauthorized,
    Paused,
    AlreadyRegistered,
    PlayerNotRegistered,
    DuplicateSessionId,
    InvalidInput,
    CapacityExceeded,
}

#[sails_rs::event]
#[sails_rs::sails_type]
pub enum AetherBladeEvent {
    PlayerRegistered {
        player: ActorId,
        name: String,
    },
    RunSubmitted {
        player: ActorId,
        name: String,
        session_id: String,
        affinity: Affinity,
        distance_m: u32,
        wave: u32,
        rank: Rank,
        duration_ms: u64,
        biome_reached: u8,
        kills_by_type: KillsByType,
        spells_cast_by_type: SpellsCastByType,
        max_kick_combo: u8,
        damage_taken: u32,
        death_cause: String,
        event_log_hash: [u8; 32],
        submitted_at: u64,
    },
    OperatorUpdated {
        operator: ActorId,
    },
    ContractPaused,
    ContractUnpaused,
}

struct PlayerState {
    profile: PlayerProfile,
    affinity_counts: [u32; 4],
    recent_runs: VecDeque<RunRecord>,
}

pub struct ContractState {
    admin: ActorId,
    operator: ActorId,
    paused: bool,
    seq: u64,
    name_nonce: u64,
    total_runs: u64,
    total_kills: u64,
    players: BTreeMap<ActorId, PlayerState>,
    used_names: BTreeSet<String>,
    used_sessions_set: BTreeSet<String>,
    used_sessions_order: VecDeque<String>,
    global_leaderboard: Vec<LeaderboardEntry>,
    affinity_leaderboards: [Vec<LeaderboardEntry>; 4],
    recent_global_runs: VecDeque<GlobalRunSummary>,
}

impl ContractState {
    fn new(admin: ActorId, operator: ActorId) -> Self {
        Self {
            admin,
            operator,
            paused: false,
            seq: 0,
            name_nonce: 0,
            total_runs: 0,
            total_kills: 0,
            players: BTreeMap::new(),
            used_names: BTreeSet::new(),
            used_sessions_set: BTreeSet::new(),
            used_sessions_order: VecDeque::new(),
            global_leaderboard: Vec::new(),
            affinity_leaderboards: [Vec::new(), Vec::new(), Vec::new(), Vec::new()],
            recent_global_runs: VecDeque::new(),
        }
    }

    fn generate_unique_name(&mut self, player: ActorId, now: u64) -> String {
        let pb = player.as_ref();
        loop {
            self.name_nonce = self.name_nonce.wrapping_add(1);
            let n = self.name_nonce;
            let seed0 = (pb[0] as usize)
                .wrapping_add(pb[7] as usize)
                .wrapping_add((n as usize).wrapping_mul(3))
                .wrapping_add((now & 0xff) as usize);
            let seed1 = (pb[3] as usize)
                .wrapping_add(pb[15] as usize)
                .wrapping_add((n as usize).wrapping_mul(5))
                .wrapping_add(((now >> 8) & 0xff) as usize);

            let num_seed = ((pb[1] as u64) << 24)
                ^ ((pb[11] as u64) << 16)
                ^ ((pb[23] as u64) << 8)
                ^ (pb[31] as u64)
                ^ now.wrapping_mul(2654435761)
                ^ n.wrapping_mul(7919);
            let code = 1000 + (num_seed % 9000);

            let adj = ADJECTIVES[seed0 % ADJECTIVES.len()];
            let noun = NOUNS[seed1 % NOUNS.len()];
            let candidate = sails_rs::format!("{}{}-{}", adj, noun, code);
            if !self.used_names.contains(&candidate) {
                self.used_names.insert(candidate.clone());
                return candidate;
            }
        }
    }

    fn insert_leaderboard(board: &mut Vec<LeaderboardEntry>, entry: LeaderboardEntry) {
        if let Some(pos) = board.iter().position(|e| e.player == entry.player) {
            if cmp_entry(&entry, &board[pos]) == Ordering::Less {
                board[pos] = entry;
            } else {
                return;
            }
        } else {
            board.push(entry);
        }

        board.sort_by(cmp_entry);
        if board.len() > MAX_LEADERBOARD {
            board.truncate(MAX_LEADERBOARD);
        }
    }
}

fn cmp_entry(a: &LeaderboardEntry, b: &LeaderboardEntry) -> Ordering {
    b.distance_m
        .cmp(&a.distance_m)
        .then_with(|| b.wave.cmp(&a.wave))
        .then_with(|| a.submitted_at.cmp(&b.submitted_at))
        .then_with(|| a.seq.cmp(&b.seq))
}

fn paginate<T: Clone>(items: &[T], offset: u32, limit: u32) -> Vec<T> {
    let start = offset as usize;
    if start >= items.len() || limit == 0 {
        return Vec::new();
    }
    let end = start.saturating_add(limit.min(MAX_LEADERBOARD as u32) as usize).min(items.len());
    items[start..end].to_vec()
}

pub struct AetherBladeService<'a> {
    state: &'a RefCell<ContractState>,
}

impl<'a> AetherBladeService<'a> {
    pub fn new(state: &'a RefCell<ContractState>) -> Self {
        Self { state }
    }
}

#[service(events = AetherBladeEvent)]
impl<'a> AetherBladeService<'a> {

    #[export(unwrap_result)]
    pub fn register(&mut self, player: ActorId) -> Result<PlayerProfile, ContractError> {
        let caller = Syscall::message_source();
        let mut st = self.state.borrow_mut();
        if st.paused {
            return Err(ContractError::Paused);
        }
        if caller != player && caller != st.operator && caller != st.admin {
            return Err(ContractError::Unauthorized);
        }
        if st.players.contains_key(&player) {
            return Err(ContractError::AlreadyRegistered);
        }
        if st.players.len() >= MAX_PLAYERS {
            return Err(ContractError::CapacityExceeded);
        }

        let now = Syscall::block_timestamp();
        let name = st.generate_unique_name(player, now);
        let profile = PlayerProfile {
            player,
            name: name.clone(),
            total_runs: 0,
            best_distance: 0,
            best_wave: 0,
            total_kills: 0,
            favorite_affinity: Affinity::Fire,
            registered_at: now,
        };

        st.players.insert(
            player,
            PlayerState {
                profile: profile.clone(),
                affinity_counts: [0; 4],
                recent_runs: VecDeque::with_capacity(MAX_RUNS_PER_PLAYER),
            },
        );

        self.emit_event(AetherBladeEvent::PlayerRegistered { player, name })
            .expect("Event error");
        Ok(profile)
    }

    #[export(unwrap_result)]
    pub fn submit_run(
        &mut self,
        player: ActorId,
        session_id: String,
        run_data: RunInput,
    ) -> Result<RunRecord, ContractError> {
        let caller = Syscall::message_source();
        let mut st = self.state.borrow_mut();
        if st.paused {
            return Err(ContractError::Paused);
        }
        if caller != st.operator && caller != st.admin {
            return Err(ContractError::Unauthorized);
        }
        if session_id.is_empty()
            || session_id.len() > MAX_STRING_LEN
            || run_data.death_cause.len() > MAX_STRING_LEN
            || run_data.biome_reached > 3
            || run_data.wave == 0
        {
            return Err(ContractError::InvalidInput);
        }
        if st.used_sessions_set.contains(&session_id) {
            return Err(ContractError::DuplicateSessionId);
        }
        if !st.players.contains_key(&player) {
            return Err(ContractError::PlayerNotRegistered);
        }

        if st.used_sessions_order.len() >= MAX_SESSION_IDS {
            if let Some(evicted) = st.used_sessions_order.pop_front() {
                st.used_sessions_set.remove(&evicted);
            }
        }
        st.used_sessions_set.insert(session_id.clone());
        st.used_sessions_order.push_back(session_id.clone());

        st.seq = st.seq.saturating_add(1);
        let seq = st.seq;
        let now = Syscall::block_timestamp();
        let run_kills = run_data.kills_by_type.total();
        let canonical_rank = Rank::from_distance(run_data.distance_m);

        let record = RunRecord {
            session_id: session_id.clone(),
            affinity: run_data.affinity,
            distance_m: run_data.distance_m,
            wave: run_data.wave,
            rank: canonical_rank,
            duration_ms: run_data.duration_ms,
            biome_reached: run_data.biome_reached,
            kills_by_type: run_data.kills_by_type,
            spells_cast_by_type: run_data.spells_cast_by_type,
            max_kick_combo: run_data.max_kick_combo,
            damage_taken: run_data.damage_taken,
            death_cause: run_data.death_cause.clone(),
            event_log_hash: run_data.event_log_hash,
            submitted_at: now,
            seq,
        };

        let player_name = {
            let pstate = st.players.get_mut(&player).expect("checked");
            pstate.profile.total_runs = pstate.profile.total_runs.saturating_add(1);
            if run_data.distance_m > pstate.profile.best_distance {
                pstate.profile.best_distance = run_data.distance_m;
            }
            if run_data.wave > pstate.profile.best_wave {
                pstate.profile.best_wave = run_data.wave;
            }
            pstate.profile.total_kills = pstate.profile.total_kills.saturating_add(run_kills);

            let aff_idx = run_data.affinity.as_index();
            pstate.affinity_counts[aff_idx] = pstate.affinity_counts[aff_idx].saturating_add(1);
            let mut best_idx = aff_idx;
            let mut best_count = pstate.affinity_counts[aff_idx];
            for (idx, &cnt) in pstate.affinity_counts.iter().enumerate() {
                if cnt > best_count {
                    best_count = cnt;
                    best_idx = idx;
                }
            }
            pstate.profile.favorite_affinity = match best_idx {
                0 => Affinity::Fire,
                1 => Affinity::Ice,
                2 => Affinity::Earth,
                _ => Affinity::Wind,
            };

            if pstate.recent_runs.len() >= MAX_RUNS_PER_PLAYER {
                pstate.recent_runs.pop_back();
            }
            pstate.recent_runs.push_front(record.clone());
            pstate.profile.name.clone()
        };

        st.total_runs = st.total_runs.saturating_add(1);
        st.total_kills = st.total_kills.saturating_add(run_kills as u64);

        if st.recent_global_runs.len() >= MAX_RECENT_GLOBAL_RUNS {
            st.recent_global_runs.pop_back();
        }
        st.recent_global_runs.push_front(GlobalRunSummary {
            player,
            name: player_name.clone(),
            run: record.clone(),
        });

        let lb_entry = LeaderboardEntry {
            player,
            name: player_name.clone(),
            affinity: run_data.affinity,
            distance_m: run_data.distance_m,
            wave: run_data.wave,
            rank: canonical_rank,
            submitted_at: now,
            seq,
        };
        ContractState::insert_leaderboard(&mut st.global_leaderboard, lb_entry.clone());
        let aff_board = &mut st.affinity_leaderboards[run_data.affinity.as_index()];
        ContractState::insert_leaderboard(aff_board, lb_entry);

        self.emit_event(AetherBladeEvent::RunSubmitted {
            player,
            name: player_name,
            session_id,
            affinity: record.affinity,
            distance_m: record.distance_m,
            wave: record.wave,
            rank: record.rank,
            duration_ms: record.duration_ms,
            biome_reached: record.biome_reached,
            kills_by_type: record.kills_by_type,
            spells_cast_by_type: record.spells_cast_by_type,
            max_kick_combo: record.max_kick_combo,
            damage_taken: record.damage_taken,
            death_cause: record.death_cause.clone(),
            event_log_hash: record.event_log_hash,
            submitted_at: record.submitted_at,
        })
        .expect("Event error");

        Ok(record)
    }

    #[export(unwrap_result)]
    pub fn set_operator(&mut self, new_operator: ActorId) -> Result<(), ContractError> {
        let caller = Syscall::message_source();
        let mut st = self.state.borrow_mut();
        if caller != st.admin {
            return Err(ContractError::Unauthorized);
        }
        st.operator = new_operator;
        self.emit_event(AetherBladeEvent::OperatorUpdated {
            operator: new_operator,
        })
        .expect("Event error");
        Ok(())
    }

    #[export(unwrap_result)]
    pub fn pause(&mut self) -> Result<(), ContractError> {
        let caller = Syscall::message_source();
        let mut st = self.state.borrow_mut();
        if caller != st.admin {
            return Err(ContractError::Unauthorized);
        }
        st.paused = true;
        self.emit_event(AetherBladeEvent::ContractPaused)
            .expect("Event error");
        Ok(())
    }

    #[export(unwrap_result)]
    pub fn unpause(&mut self) -> Result<(), ContractError> {
        let caller = Syscall::message_source();
        let mut st = self.state.borrow_mut();
        if caller != st.admin {
            return Err(ContractError::Unauthorized);
        }
        st.paused = false;
        self.emit_event(AetherBladeEvent::ContractUnpaused)
            .expect("Event error");
        Ok(())
    }

    #[export]
    pub fn get_player(&self, player: ActorId) -> Option<PlayerProfile> {
        self.state
            .borrow()
            .players
            .get(&player)
            .map(|p| p.profile.clone())
    }

    #[export]
    pub fn get_leaderboard(
        &self,
        affinity: Option<Affinity>,
        offset: u32,
        limit: u32,
    ) -> LeaderboardPage {
        let st = self.state.borrow();
        let board = match affinity {
            Some(aff) => &st.affinity_leaderboards[aff.as_index()],
            None => &st.global_leaderboard,
        };
        LeaderboardPage {
            entries: paginate(board, offset, limit),
            total: board.len() as u32,
        }
    }

    #[export]
    pub fn get_player_runs(&self, player: ActorId, offset: u32, limit: u32) -> PlayerRunsPage {
        let st = self.state.borrow();
        let Some(pstate) = st.players.get(&player) else {
            return PlayerRunsPage {
                runs: Vec::new(),
                total: 0,
            };
        };
        let all: Vec<RunRecord> = pstate.recent_runs.iter().cloned().collect();
        let total = all.len() as u32;
        PlayerRunsPage {
            runs: paginate(&all, offset, limit),
            total,
        }
    }

    #[export]
    pub fn get_global_stats(&self, offset: u32, limit: u32) -> GlobalStatsPage {
        let st = self.state.borrow();
        let top = st.global_leaderboard.first();
        let recent_all: Vec<GlobalRunSummary> = st.recent_global_runs.iter().cloned().collect();
        let total_recent = recent_all.len() as u32;
        GlobalStatsPage {
            total_players: st.players.len() as u32,
            total_runs: st.total_runs,
            total_kills: st.total_kills,
            best_distance: top.map(|e| e.distance_m).unwrap_or(0),
            top_player_name: top.map(|e| e.name.clone()),
            paused: st.paused,
            admin: st.admin,
            operator: st.operator,
            recent_runs: paginate(&recent_all, offset, limit),
            total_recent,
        }
    }
}

pub struct AetherBladeProgram {
    state: RefCell<ContractState>,
}

#[program]
impl AetherBladeProgram {
    pub fn new(operator: ActorId) -> Self {
        let admin = Syscall::message_source();
        Self {
            state: RefCell::new(ContractState::new(admin, operator)),
        }
    }

    pub fn aether_blade(&self) -> AetherBladeService<'_> {
        AetherBladeService::new(&self.state)
    }
}
