use aether_blade_app::MAX_RUNS_PER_PLAYER;
use aether_blade_client::aether_blade::events::AetherBladeEvents;
use aether_blade_client::aether_blade::{
    AetherBlade as _, Affinity, ContractError, KillsByType, Rank, RunInput, SpellsCastByType,
};
use aether_blade_client::{AetherBladeClient as _, AetherBladeClientCtors as _, AetherBladeClientProgram};
use futures::StreamExt;
use sails_rs::client::{GearEnv as _, GtestEnv};
use sails_rs::gtest::constants::{DEFAULT_USER_ALICE, DEFAULT_USERS_INITIAL_BALANCE};
use sails_rs::gtest::System;
use sails_rs::prelude::*;

const ADMIN: u64 = DEFAULT_USER_ALICE;
const OPERATOR: u64 = 100;
const PLAYER_1: u64 = 101;
const PLAYER_2: u64 = 102;
const PLAYER_3: u64 = 103;
const STRANGER: u64 = 104;

fn rank_for(dist_m: u32) -> Rank {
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

fn sample_run(affinity: Affinity, distance_m: u32, wave: u32, kills_beetle: u32) -> RunInput {
    RunInput {
        affinity,
        distance_m,
        wave,
        rank: rank_for(distance_m),
        duration_ms: 45_000,
        biome_reached: ((distance_m / 350) % 4) as u8,
        kills_by_type: KillsByType {
            beetle: kills_beetle,
            wasp: 2,
            wizard: 1,
            golem: 0,
        },
        spells_cast_by_type: SpellsCastByType {
            fire: 3,
            ice: 1,
            earth: 0,
            wind: 0,
            volt: 1,
            cryo: 0,
        },
        max_kick_combo: 3,
        damage_taken: 3,
        death_cause: "enemy:beetle".to_string(),
        event_log_hash: [0xAB; 32],
    }
}

fn setup_env() -> (GtestEnv, CodeId, ActorId) {
    let system = System::new();
    system.init_logger();
    for id in [ADMIN, OPERATOR, PLAYER_1, PLAYER_2, PLAYER_3, STRANGER] {
        system.mint_to(id, DEFAULT_USERS_INITIAL_BALANCE);
    }
    let code_id = system.submit_code(aether_blade_contract::WASM_BINARY);
    let env = GtestEnv::new(system, ADMIN.into());
    (env, code_id, OPERATOR.into())
}

#[tokio::test]
async fn test_register_unique_name_and_duplicate_wallet_rejected() {
    let (env, code_id, op) = setup_env();
    let program = env
        .deploy::<AetherBladeClientProgram>(code_id, b"salt-reg".to_vec())
        .new(op)
        .await
        .unwrap();

    let mut svc = program.aether_blade();

    let p1 = svc
        .register(PLAYER_1.into())
        .with_actor_id(PLAYER_1.into())
        .await
        .unwrap()
        .unwrap();
    let p2 = svc
        .register(PLAYER_2.into())
        .with_actor_id(op)
        .await
        .unwrap()
        .unwrap();

    assert_ne!(p1.name, p2.name);
    assert!(p1.name.contains('-'));
    assert!(p2.name.contains('-'));
    assert_eq!(p1.total_runs, 0);

    // Duplicate registration for the same wallet must fail
    let dup = svc
        .register(PLAYER_1.into())
        .with_actor_id(PLAYER_1.into())
        .await
        .unwrap();
    assert_eq!(dup, Err(ContractError::AlreadyRegistered));

    // Unauthorized caller cannot register someone else's wallet
    let unauth = svc
        .register(PLAYER_3.into())
        .with_actor_id(STRANGER.into())
        .await
        .unwrap();
    assert_eq!(unauth, Err(ContractError::Unauthorized));
}

#[tokio::test]
async fn test_submit_run_permissions_and_duplicate_session() {
    let (env, code_id, op) = setup_env();
    let program = env
        .deploy::<AetherBladeClientProgram>(code_id, b"salt-perm".to_vec())
        .new(op)
        .await
        .unwrap();

    let mut svc = program.aether_blade();
    svc.register(PLAYER_1.into())
        .with_actor_id(PLAYER_1.into())
        .await
        .unwrap()
        .unwrap();

    // Non-operator (even player themselves or stranger) cannot submit runs
    let bad_caller = svc
        .submit_run(PLAYER_1.into(), "sess-1".into(), sample_run(Affinity::Fire, 750, 2, 4))
        .with_actor_id(PLAYER_1.into())
        .await
        .unwrap();
    assert_eq!(bad_caller, Err(ContractError::Unauthorized));

    let bad_stranger = svc
        .submit_run(PLAYER_1.into(), "sess-1".into(), sample_run(Affinity::Fire, 750, 2, 4))
        .with_actor_id(STRANGER.into())
        .await
        .unwrap();
    assert_eq!(bad_stranger, Err(ContractError::Unauthorized));

    // Authorized operator succeeds and emits RunSubmitted event
    let mut events = svc.listen().await.unwrap();
    let rec = svc
        .submit_run(PLAYER_1.into(), "sess-1".into(), sample_run(Affinity::Fire, 750, 2, 4))
        .with_actor_id(op)
        .await
        .unwrap()
        .unwrap();
    assert_eq!(rec.distance_m, 750);
    assert_eq!(rec.rank, Rank::AetherAdept);

    let (_, evt) = events.next().await.expect("expected RunSubmitted event");
    match evt {
        AetherBladeEvents::RunSubmitted { player, session_id, distance_m, .. } => {
            assert_eq!(player, PLAYER_1.into());
            assert_eq!(session_id, "sess-1");
            assert_eq!(distance_m, 750);
        }
        other => std::panic!("Unexpected event: {:?}", other),
    }

    // Duplicate session_id must fail
    let dup_sess = svc
        .submit_run(PLAYER_1.into(), "sess-1".into(), sample_run(Affinity::Fire, 900, 2, 5))
        .with_actor_id(op)
        .await
        .unwrap();
    assert_eq!(dup_sess, Err(ContractError::DuplicateSessionId));

    // set_operator by non-admin fails; admin succeeds and new operator can submit
    assert_eq!(
        svc.set_operator(STRANGER.into()).with_actor_id(op).await.unwrap(),
        Err(ContractError::Unauthorized)
    );
    svc.set_operator(PLAYER_3.into()).with_actor_id(ADMIN.into()).await.unwrap().unwrap();
    let rec2 = svc
        .submit_run(PLAYER_1.into(), "sess-2".into(), sample_run(Affinity::Ice, 1600, 3, 6))
        .with_actor_id(PLAYER_3.into())
        .await
        .unwrap()
        .unwrap();
    assert_eq!(rec2.rank, Rank::BladeMaster);
}

#[tokio::test]
async fn test_leaderboard_ranking_ties_and_affinity_filter() {
    let (env, code_id, op) = setup_env();
    let program = env
        .deploy::<AetherBladeClientProgram>(code_id, b"salt-lb".to_vec())
        .new(op)
        .await
        .unwrap();

    let mut svc = program.aether_blade();
    for p in [PLAYER_1, PLAYER_2, PLAYER_3] {
        svc.register(p.into()).with_actor_id(op).await.unwrap().unwrap();
    }

    // Player 1 submits 1200m wave 3 (Earth) FIRST (earlier)
    svc.submit_run(PLAYER_1.into(), "s-p1-a".into(), sample_run(Affinity::Earth, 1200, 3, 5))
        .with_actor_id(op)
        .await
        .unwrap()
        .unwrap();

    // Player 2 submits 1200m wave 3 (Fire) SECOND (same distance & wave -> loses tiebreak to P1)
    svc.submit_run(PLAYER_2.into(), "s-p2-a".into(), sample_run(Affinity::Fire, 1200, 3, 8))
        .with_actor_id(op)
        .await
        .unwrap()
        .unwrap();

    // Player 3 submits 1200m wave 4 (Ice) -> higher wave beats both P1 and P2
    svc.submit_run(PLAYER_3.into(), "s-p3-a".into(), sample_run(Affinity::Ice, 1200, 4, 2))
        .with_actor_id(op)
        .await
        .unwrap()
        .unwrap();

    // Player 2 improves with a 3100m Wind run -> becomes #1 globally, while Fire board keeps their 1200m Fire run
    svc.submit_run(PLAYER_2.into(), "s-p2-b".into(), sample_run(Affinity::Wind, 3100, 6, 15))
        .with_actor_id(op)
        .await
        .unwrap()
        .unwrap();

    let global = svc.get_leaderboard(None, 0, 10).await.unwrap();
    assert_eq!(global.total, 3);
    assert_eq!(global.entries[0].player, PLAYER_2.into());
    assert_eq!(global.entries[0].distance_m, 3100);
    assert_eq!(global.entries[0].rank, Rank::CyberLegend);
    assert_eq!(global.entries[1].player, PLAYER_3.into());
    assert_eq!(global.entries[2].player, PLAYER_1.into());

    // Affinity filter: Fire shows Player 2's Fire run cleanly
    let fire_lb = svc.get_leaderboard(Some(Affinity::Fire), 0, 10).await.unwrap();
    assert_eq!(fire_lb.total, 1);
    assert_eq!(fire_lb.entries[0].player, PLAYER_2.into());
    assert_eq!(fire_lb.entries[0].distance_m, 1200);

    let p2_prof = svc.get_player(PLAYER_2.into()).await.unwrap().unwrap();
    assert_eq!(p2_prof.total_runs, 2);
    assert_eq!(p2_prof.best_distance, 3100);
    assert_eq!(p2_prof.best_wave, 6);

    let p2_runs = svc.get_player_runs(PLAYER_2.into(), 0, 5).await.unwrap();
    assert_eq!(p2_runs.total, 2);
    assert_eq!(p2_runs.runs[0].session_id, "s-p2-b");

    let stats = svc.get_global_stats(0, 10).await.unwrap();
    assert_eq!(stats.total_players, 3);
    assert_eq!(stats.total_runs, 4);
    assert_eq!(stats.best_distance, 3100);
}

#[tokio::test]
async fn test_pause_unpause_and_bounded_history() {
    let (env, code_id, op) = setup_env();
    let program = env
        .deploy::<AetherBladeClientProgram>(code_id, b"salt-pause".to_vec())
        .new(op)
        .await
        .unwrap();

    let mut svc = program.aether_blade();
    svc.register(PLAYER_1.into()).with_actor_id(op).await.unwrap().unwrap();

    // Non-admin cannot pause
    assert_eq!(svc.pause().with_actor_id(op).await.unwrap(), Err(ContractError::Unauthorized));

    // Admin pauses
    svc.pause().with_actor_id(ADMIN.into()).await.unwrap().unwrap();
    assert_eq!(
        svc.register(PLAYER_2.into()).with_actor_id(op).await.unwrap(),
        Err(ContractError::Paused)
    );
    assert_eq!(
        svc.submit_run(PLAYER_1.into(), "s-paused".into(), sample_run(Affinity::Fire, 100, 1, 1))
            .with_actor_id(op)
            .await
            .unwrap(),
        Err(ContractError::Paused)
    );

    // Admin unpauses
    svc.unpause().with_actor_id(ADMIN.into()).await.unwrap().unwrap();

    // Submit MAX_RUNS_PER_PLAYER + 5 runs to verify bounded per-player history
    for i in 0..(MAX_RUNS_PER_PLAYER + 5) {
        let sid = format!("bound-{}", i);
        svc.submit_run(PLAYER_1.into(), sid, sample_run(Affinity::Fire, 200 + i as u32, 1, 1))
            .with_actor_id(op)
            .await
            .unwrap()
            .unwrap();
    }

    let runs = svc.get_player_runs(PLAYER_1.into(), 0, 50).await.unwrap();
    assert_eq!(runs.total, MAX_RUNS_PER_PLAYER as u32);
    assert_eq!(runs.runs.len(), MAX_RUNS_PER_PLAYER);
    let prof = svc.get_player(PLAYER_1.into()).await.unwrap().unwrap();
    assert_eq!(prof.total_runs, (MAX_RUNS_PER_PLAYER + 5) as u32);
}
