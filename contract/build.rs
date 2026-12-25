fn main() {
    if let Some((_, wasm_path)) = sails_rs::build_wasm() {
        sails_rs::ClientBuilder::<aether_blade_app::AetherBladeProgram>::from_wasm_path(wasm_path)
            .build_idl();
    }
}
