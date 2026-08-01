//! DropViz WASM module — real FastCDC chunking + BLAKE3 content
//! addressing for the LimniFS browser demo.
//!
//! Uses the SAME gear table seed, mask computation, and two-level
//! boundary search as `limnifs-write::chunker::FastCDC`. The chunk
//! sizes are reduced (2 KiB / 8 KiB / 32 KiB) for demo purposes.

use wasm_bindgen::prelude::*;

const MIN_SIZE: usize = 2 * 1024;
const AVG_SIZE: usize = 8 * 1024;
const MAX_SIZE: usize = 32 * 1024;

#[wasm_bindgen]
pub struct DropViz {
    gear: [u64; 256],
    mask1: u64,
    mask2: u64,
}

#[wasm_bindgen]
impl DropViz {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        let mut gear = [0u64; 256];
        let mut state: u64 = 0x0123_4567_89AB_CDEF;
        for entry in &mut gear {
            state = splitmix64(state);
            *entry = state;
        }
        Self {
            gear,
            mask1: mask_for(AVG_SIZE - MIN_SIZE),
            mask2: mask_for(MAX_SIZE - AVG_SIZE),
        }
    }

    /// Chunk a file and return JSON with chunk info.
    pub fn chunk_and_hash(&self, data: &[u8]) -> String {
        let mut chunks: Vec<ChunkJson> = Vec::new();
        let mut start = 0;
        let mut seen: std::collections::HashSet<String> = std::collections::HashSet::new();

        while start < data.len() {
            let end = self.find_boundary(data, start);
            let chunk = &data[start..end];
            let hash = blake3::hash(chunk);
            let hex = hash.to_hex().to_string();
            seen.insert(hex.clone());

            chunks.push(ChunkJson {
                i: chunks.len(),
                off: start,
                len: end - start,
                h: format!("b3:{}…", &hex[..12]),
                dup: !seen.insert(hex.clone()) && seen.contains(&hex),
            });
            // re-insert (workaround for the dup check above)
            seen.insert(hex);
            start = end;
        }

        let result = ChunkResultJson {
            total: data.len(),
            count: chunks.len(),
            unique: seen.len(),
            chunks,
        };

        serde_json::to_string(&result).unwrap_or_else(|_| "{}".into())
    }

    /// Hash a byte slice with BLAKE3, returning hex.
    pub fn hash_hex(&self, data: &[u8]) -> String {
        blake3::hash(data).to_hex().to_string()
    }

    fn find_boundary(&self, data: &[u8], start: usize) -> usize {
        let data_len = data.len();
        if data_len <= start {
            return start;
        }
        let max_end = (start + MAX_SIZE).min(data_len);
        if max_end - start <= MIN_SIZE {
            return max_end;
        }

        let mut fp: u64 = 0;
        let avg_end = (start + AVG_SIZE).min(max_end);
        let mut i = start + MIN_SIZE;

        while i < avg_end {
            fp = (fp << 1).wrapping_add(self.gear[usize::from(data[i])]);
            if fp & self.mask1 == 0 {
                return i + 1;
            }
            i += 1;
        }
        while i < max_end {
            fp = (fp << 1).wrapping_add(self.gear[usize::from(data[i])]);
            if fp & self.mask2 == 0 {
                return i + 1;
            }
            i += 1;
        }
        max_end
    }
}

impl Default for DropViz {
    fn default() -> Self {
        Self::new()
    }
}

fn mask_for(range: usize) -> u64 {
    if range == 0 {
        return 0;
    }
    let bits = (64 - range.leading_zeros()).saturating_sub(1).max(1);
    (1u64 << bits) - 1
}

fn splitmix64(mut state: u64) -> u64 {
    state = state.wrapping_add(0x9E37_79B9_7F4A_7C15);
    let mut z = state;
    z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
    z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
    z ^ (z >> 31)
}

#[derive(serde::Serialize)]
struct ChunkJson {
    i: usize,
    off: usize,
    len: usize,
    h: String,
    dup: bool,
}

#[derive(serde::Serialize)]
struct ChunkResultJson {
    total: usize,
    count: usize,
    unique: usize,
    chunks: Vec<ChunkJson>,
}
