#![no_std]

#[cfg(target_arch = "wasm32")]
pub use aether_blade_app::wasm::*;

#[cfg(not(target_arch = "wasm32"))]
include!(concat!(env!("OUT_DIR"), "/wasm_binary.rs"));
