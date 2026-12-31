// Information architecture content: audiences (who LimniFS is for) and
// use cases (what teams do with it).
//
// Every claim below is taken from the LimniFS v0.4.16 repository docs
// (README.md, docs/configuration.md, docs/read-api.md, docs/real-workloads.md,
// docs/benchmark-scorecard.md, docs/erofs.md, docs/ml-xform.md,
// docs/ml-tensor-dedup.md, docs/security-audit-scope.md,
// docs/selective-disclosure.md, docs/cryptographic-erasure.md,
// docs/wasm-ops.md, docs/anchoring.md, docs/por.md, docs/lazy-pull-toc.md).

export interface Link {
  label: string
  href: string
}

export interface EvidenceItem {
  value: string
  label: string
  source?: Link
}

export interface Capability {
  title: string
  body: string
  link?: Link
}

export interface CommandBlock {
  title: string
  code: string
}

export interface Audience {
  slug: string
  name: string
  shortName: string
  tagline: string
  summary: string
  youAre: string[]
  capabilities: Capability[]
  evidence: EvidenceItem[]
  limits: string[]
  useCases: string[]
  docs: Link[]
}

export interface UseCase {
  slug: string
  name: string
  shortName: string
  tagline: string
  summary: string
  problem: string
  capabilities: Capability[]
  evidence: EvidenceItem[]
  commands: CommandBlock[]
  limits: string[]
  audiences: string[]
  docs: Link[]
}

const REPO = 'https://github.com/limnifs/limnifs'
const DOC = (name: string) => `${REPO}/blob/main/docs/${name}`

export const DOC_LINKS = {
  readme: { label: 'limnifs/limnifs README', href: `${REPO}/blob/main/README.md` },
  configuration: { label: 'docs/configuration.md', href: DOC('configuration.md') },
  readApi: { label: 'docs/read-api.md', href: DOC('read-api.md') },
  realWorkloads: { label: 'docs/real-workloads.md', href: DOC('real-workloads.md') },
  scorecard: { label: 'docs/benchmark-scorecard.md', href: DOC('benchmark-scorecard.md') },
  readPerformance: { label: 'docs/read-performance.md', href: DOC('read-performance.md') },
  erofs: { label: 'docs/erofs.md', href: DOC('erofs.md') },
  mlXform: { label: 'docs/ml-xform.md', href: DOC('ml-xform.md') },
  mlTensorDedup: { label: 'docs/ml-tensor-dedup.md', href: DOC('ml-tensor-dedup.md') },
  securityAudit: { label: 'docs/security-audit-scope.md', href: DOC('security-audit-scope.md') },
  selectiveDisclosure: { label: 'docs/selective-disclosure.md', href: DOC('selective-disclosure.md') },
  cryptoErasure: { label: 'docs/cryptographic-erasure.md', href: DOC('cryptographic-erasure.md') },
  wasmOps: { label: 'docs/wasm-ops.md', href: DOC('wasm-ops.md') },
  anchoring: { label: 'docs/anchoring.md', href: DOC('anchoring.md') },
  por: { label: 'docs/por.md', href: DOC('por.md') },
  lazyPullToc: { label: 'docs/lazy-pull-toc.md', href: DOC('lazy-pull-toc.md') },
  formatSpec: { label: 'docs/format-spec.md', href: DOC('format-spec.md') },
  formatStability: { label: 'docs/format-stability.md', href: DOC('format-stability.md') },
  customLocators: { label: 'docs/custom-locators.md', href: DOC('custom-locators.md') },
  tebakoProposal: { label: 'tebako adapter proposal', href: DOC('tebako-integration-proposal.md') },
  releases: { label: 'GitHub releases', href: `${REPO}/releases` },
  spec: { label: 'limnifs/spec', href: 'https://github.com/limnifs/spec' },
  pyReader: { label: 'limnifs/limnifs-py', href: 'https://github.com/limnifs/limnifs-py' },
  reader: { label: 'limnifs-reader', href: `${REPO}/tree/main/limnifs-reader` },
  wasmReadme: { label: 'limnifs-wasm README', href: `${REPO}/blob/main/limnifs-wasm/README.md` },
  vectors: {
    label: 'SHA-256-pinned conformance vectors',
    href: `${REPO}/blob/main/limnifs-conformance/spec-vectors.sha256`,
  },
  formatGuide: { label: 'Format guide', href: '/format/' },
  specSite: { label: 'Specification', href: '/spec/' },
  performance: { label: 'Performance', href: '/performance/' },
  longevity: { label: 'Read this archive in 20 years', href: '/longevity/' },
  getStarted: { label: 'Get started', href: '/get-started/' },
  cliReference: { label: 'CLI reference', href: '/docs/cli/' },
  wasmDemo: { label: 'WASM ops demo', href: '/wasm-demo/' },
} as const

export const AUDIENCES: Audience[] = [
  {
    slug: 'ai-ml-infrastructure',
    name: 'AI & ML infrastructure teams',
    shortName: 'AI & ML infrastructure',
    tagline: 'Distribute and archive model weights once, across every version and serialization.',
    summary:
      'For teams moving checkpoints between training, evaluation, and serving — and keeping every version and serialization of a model. LimniFS deduplicates at the content-defined chunk level, canonicalizes common model containers in the archive, and reads checkpoints from object storage on demand.',
    youAre: [
      'You publish the same checkpoint in several serializations and re-download a full copy per variant.',
      'You keep many versions of a model, and most bytes are identical between them.',
      'You want cold checkpoints to stay small without making a random read decode the whole archive.',
      'Your serving cluster reads from object storage or a CDN instead of local disk.',
    ],
    capabilities: [
      {
        title: 'Chunk-level dedupe across versions and serializations',
        body:
          'DropId = BLAKE3(plaintext). FastCDC cuts every file into content-defined chunks, so identical bytes collapse to one drop before compression — across files, variants and snapshots. Codec, encryption and erasure coding are representations and never change identity.',
        link: { label: 'Identity and Merkle root', href: '/spec/identity/' },
      },
      {
        title: 'ml-xform: canonical tensor stream',
        body:
          'Codec 0x35 parses safetensors, PyTorch zip and HDF5 checkpoints and emits tensors sorted by (name, shape, dtype) in one canonical layout with a reconstruction section that restores the exact container bytes. The three Whisper-tiny containers produce a byte-identical 151,053,665 B canonical stream (167 tensors).',
        link: DOC_LINKS.mlXform,
      },
      {
        title: 'Tensor-level dedup and delta (opt-in, 0.4.16)',
        body:
          'Codec 0x39 (`ml-tensor-delta`, `MTD1`) splits safetensors, PyTorch zip, HDF5 and GGUF containers into per-tensor content-addressed drops and delta-encodes changed tensors against a base snapshot (XOR, float-dtype conversion, quantization-aware residuals). CLI: `limni limn --ml-tensor`, `limni layer --ml-tensor`; `--base` resolves the chain in extract, cat, cat-multi, tar and `verify --deep`. The default writer never emits 0x39.',
        link: DOC_LINKS.mlTensorDedup,
      },
      {
        title: 'Archive and seekable tiers',
        body:
          'max-ratio runs shuffle+xz on weight bands and PPMd7 on ≥8 MiB non-binary solid groups; archive emits per-class adaptive LMSK v2 frames (4 MiB brotli-lw text / 2 MiB shuffle+zstd weight) and max-ratio-seekable 4 MiB LMSK v1 frames, so a random read decodes one frame; balanced, web and embedded keep smaller decode units. Write fast now and deepen later without changing any DropId.',
        link: { label: 'Profiles and tuning', href: '/performance/' },
      },
      {
        title: 'Remote, network-first reads',
        body:
          'Manifest-only images fetch slab byte ranges on demand over http(s), s3 and ipfs under fetch budgets, with mirror failover and a persistent on-disk cache. `limni toc` maps every file to the exact slab ranges a client needs.',
        link: DOC_LINKS.readApi,
      },
    ],
    evidence: [
      {
        value: '61.09%',
        label: 'plaintext dedupe across four Whisper-tiny serializations (576.46 MiB logical → 224.32 MiB unique)',
        source: DOC_LINKS.realWorkloads,
      },
      {
        value: '216.22 MiB',
        label: 'balanced vault for all four serializations vs 336.46 MiB for four tar+zstd archives (byte counts exact; timings informational)',
        source: DOC_LINKS.realWorkloads,
      },
      {
        value: '7.90 MiB',
        label: 'new bytes to add pytorch_model.bin to the vault vs 84.1 MiB for a fresh archive (91% less)',
        source: DOC_LINKS.realWorkloads,
      },
      {
        value: '151,053,665 B',
        label: 'byte-identical canonical tensor stream across safetensors, PyTorch zip and HDF5, with byte-exact round trip',
        source: DOC_LINKS.mlXform,
      },
      {
        value: '77.45% / 43.01% / 85.11%',
        label: 'max-ratio gpt2 / whisper-tiny / resnet50 after shuffle+xz (scorecard, 2026-12-28)',
        source: DOC_LINKS.scorecard,
      },
      {
        value: '73.0% / 44.2% / 37.7%',
        label:
          'cumulative vault bytes vs the byte-chunk baseline with opt-in ml-tensor-delta: fine-tune (4 snapshots) / GGUF quantization (6 snapshots) / Whisper-tiny cross-container (3 snapshots); GGUF update bytes 20.3% and cross-container updates 0.15% of baseline (scorecard, 2026-12-31)',
        source: DOC_LINKS.scorecard,
      },
    ],
    limits: [
      'ml-xform canonicalizes the representation, not the identity: drop IDs stay BLAKE3 of the original container bytes, so cross-container chunk dedupe is not automatic in 0.4.x.',
      'ml-xform parses safetensors, stored PyTorch zip state dicts and old-style HDF5; Flax msgpack, compressed zips, chunked HDF5 and HDF5 v2/v3 superblocks fall back to opaque bytes.',
      'max-ratio is the archive tier: create is slow and a cold random 8 KiB read decodes a solid group (1.14 s CPU on the python sample). archive emits per-class adaptive LMSK v2 frames (brotli-lw 4 MiB text / shuffle+zstd 2 MiB weight): on bounded trees a cold 8 KiB read is 21.4–35.5 ms CPU on python (+1.54–1.95 pp ratio) and 7.3 ms on gpt2 (−0.18 pp); max-ratio-seekable keeps 4 MiB LMSK v1 frames (scorecard, 2026-12-31).',
      'Vault snapshot commits are a library API in v0.4.16; the CLI ships standalone images, layers, and the read commands.',
      'ml-tensor-delta is opt-in and its base resolution is local-chain only (no manifest-only remote base images); ONNX is not parsed and GGUF names are not mapped to Hugging Face names (scorecard, 2026-12-31).',
      'Extract of one large variant can be slower than tar+zstd (0.52–0.85 s vs 0.27–0.51 s in the Whisper-tiny run); the measured win is stored bytes and transfer.',
      'Real-workload numbers use the balanced profile on a shared host: byte counts are exact, timings are informational, and the tar baseline is zstd -3.',
    ],
    useCases: ['model-distribution', 'remote-and-cloud-reads', 'long-term-archival'],
    docs: [DOC_LINKS.mlXform, DOC_LINKS.realWorkloads, DOC_LINKS.configuration, DOC_LINKS.readApi, DOC_LINKS.lazyPullToc],
  },
  {
    slug: 'platform-image-engineering',
    name: 'Platform & image engineers',
    shortName: 'Platform & image engineering',
    tagline: 'Build, layer, export, and serve application, container, and OS images.',
    summary:
      'For teams that package software trees and ship them as images: application bundles, CI artifacts, container layers, OS payloads and package mirrors. LimniFS gives one content-addressed image format with layers, OCI and EROFS export, lazy-pull indexes and bounded decode profiles.',
    youAre: [
      'You build application or OS images and want content-addressed identity and tiny updates between versions.',
      'You publish container layers and need an OCI-compatible export or a kernel-consumable filesystem image.',
      'You serve images from a registry, object store or CDN and want clients to fetch only the bytes a read touches.',
      'You package software for cross-platform delivery and want a pure-Rust format with no GPL-3 anywhere.',
    ],
    capabilities: [
      {
        title: 'Layered, content-addressed images',
        body:
          'One .lim image packs a directory tree; DropId = BLAKE3(plaintext). `limni layer <base> <source> -o <out>` writes an image that references a base image’s drops, storing only new content; `--base` resolves the chain in extract, cat, cat-multi, tar and `verify --deep`; `limni diff` reports tree operations between images.',
        link: { label: 'Drop store and slabs', href: '/spec/drop-store/' },
      },
      {
        title: 'OCI and EROFS export',
        body:
          '`limni export-oci` writes an OCI image layout directory (config, tar layer, manifest) so a container runtime can fetch and verify the image by digest (requires the tar feature). `limni export-erofs` writes a deterministic plain-profile EROFS image with a pure-Rust writer and a verifier validated by fsck.erofs.',
        link: DOC_LINKS.erofs,
      },
      {
        title: 'Serving profiles',
        body:
          'web keeps a small decode unit (32 KiB average chunks, 64 KiB seekable frames, solid groups off) for static-site and web-asset trees; embedded targets tiny decode footprints (16 KiB chunks, 1 MiB max drop, 64 KiB frames); balanced is the default; max-ratio is the archive tier; archive (per-class adaptive LMSK v2 frames) and max-ratio-seekable (4 MiB LMSK v1 frames) bound random reads.',
        link: DOC_LINKS.configuration,
      },
      {
        title: 'Read it lazily',
        body:
          '`limni mount` (read-only FUSE, Linux and macOS), manifest-only images with `--slab-uri-prefix`, and a lazy-pull TOC (`limni toc`) that names the exact compressed slab ranges per file. Every fetched drop window is verified against its DropId.',
        link: DOC_LINKS.lazyPullToc,
      },
    ],
    evidence: [
      {
        value: '71.70 MiB',
        label: 'vault for three python:3.12.x-slim-bookworm layers (368.97 MiB logical) = 19.43%, vs 116.90 MiB tar+zstd and 135.76 MiB published OCI blobs',
        source: DOC_LINKS.realWorkloads,
      },
      {
        value: '10.58 / 10.01 MiB',
        label: 'vault update per OCI version vs 45.39 / 45.40 MiB re-pulling all layers from the registry (4.3× / 4.5× smaller)',
        source: DOC_LINKS.realWorkloads,
      },
      {
        value: '12.25 MiB',
        label: 'package-mirror vault across 3 snapshots (77.51 MiB logical) vs 13.89 MiB tar+zstd full snapshots',
        source: DOC_LINKS.realWorkloads,
      },
      {
        value: '1.93 s',
        label: 'create a 100k-file / 105 MB tree (v0.3.78) vs 104.7–108.4 s mksquashfs (54–56× faster)',
        source: DOC_LINKS.scorecard,
      },
      {
        value: '12/12',
        label: 'extract datasets at or below unsquashfs single-thread instructions retired (extract parity, #383)',
        source: { label: 'Performance', href: '/performance/' },
      },
      {
        value: '11.42% / 24.74% / 13.85% / 29.88%',
        label: 'balanced (default) after the 8 MiB ZSTD-6 solid-window groups: php / python / linux / silesia (scorecard, 2026-12-30)',
        source: DOC_LINKS.scorecard,
      },
      {
        value: '29.88%',
        label: 'Silesia at balanced vs squashfs-zstd15 29.74% — within 0.15 pp (scorecard, 2026-12-30)',
        source: DOC_LINKS.scorecard,
      },
    ],
    limits: [
      'export-oci requires a build with the tar feature and writes a local OCI image layout directory — it does not push to a registry.',
      'EROFS export is the plain uncompressed profile: no compression, no xattrs, no inline data, 4 KiB blocks, 64-byte extended inodes; images are static (no layer semantics); 32-bit block addressing supports up to 16 TiB.',
      'FUSE mount is read-only and Unix-only (Linux, macOS); Windows release binaries exist, but mount is not available there.',
      'limni convert accepts tar / tar.gz / tgz; SquashFS and DwarFS inputs are detected and rejected because no reader for either ships.',
      'A composefs export is not part of the v0.4.16 CLI; EROFS plain images can be consumed by the kernel EROFS driver.',
      'Vault snapshot commits and pruning are library APIs; the CLI surface is image read/write, layer, diff, export, TOC and mount.',
      'Real-workload numbers use balanced on a shared host (byte counts exact, timings informational); on the OCI and package datasets a path-based tar diff layer was smaller than the vault update (7.94 / 8.01 MiB) although it has no content dedupe across snapshots.',
    ],
    useCases: ['image-distribution', 'remote-and-cloud-reads', 'reproducible-builds'],
    docs: [DOC_LINKS.erofs, DOC_LINKS.realWorkloads, DOC_LINKS.configuration, DOC_LINKS.lazyPullToc, DOC_LINKS.readApi],
  },
  {
    slug: 'backup-archive',
    name: 'Backup, archive & regulated storage teams',
    shortName: 'Backup, archive & storage',
    tagline: 'Many versions of a tree stored once — encrypted, repairable, and provable.',
    summary:
      'For teams keeping long-lived copies of data: incremental snapshots, cold archives, retention obligations and right-to-erasure requests. LimniFS combines content-addressed vault snapshots, staged compression, encryption, erasure coding and per-drop key destruction in one format.',
    youAre: [
      'You keep many snapshots of a dataset and most of the bytes do not change between them.',
      'You need cold storage to compress deeply without making restore slow or breaking older references.',
      'You must encrypt at rest, survive failed storage, and prove what is in an archive without revealing it.',
      'You have retention and erasure obligations (for example GDPR right-to-be-forgotten) for individual files.',
    ],
    capabilities: [
      {
        title: 'Flat vault snapshots',
        body:
          'One shared slab namespace with a thin manifest per snapshot (spec §5.12), O(1) snapshot lookup, and content-defined chunks that dedupe across snapshots and inside changed files. Library entry points: `VaultStore`, `commit_vault_snapshot`, `VaultSlabSource`, `commit_vault_snapshot_with_drop_keys`.',
        link: DOC_LINKS.readApi,
      },
      {
        title: 'Encryption at rest',
        body:
          'XChaCha20-Poly1305 AEAD, HPKE X25519 key wrap for recipients, and opt-in post-quantum hybrid envelopes (X25519 + ML-KEM-768, envelope version 2). `limni wrap` / `limni rotate [--pq]` manage vault master key envelopes; `limni seal` / `limni open` encrypt standalone files.',
        link: DOC_LINKS.cryptoErasure,
      },
      {
        title: 'Erasure coding and repair',
        body:
          'Per-slab Reed-Solomon systematic parity (`limni limn --ec-k --ec-m` writes `.ec` sidecars), offline `limni repair`, and self-healing `limni verify --deep --repair` (opt-in; needs local EC parity). Shamir k-of-n secret sharing ships as `limni shamir-split` / `limni shamir-combine`.',
        link: { label: 'Erasure coding spec', href: '/spec/erasure-coding/' },
      },
      {
        title: 'Cryptographic erasure and selective disclosure',
        body:
          'Per-drop key envelopes let `limni erase` destroy one file’s key material while the rest of the vault stays readable, appending a hash-chained `erasure.log` (`limni verify-erasure`). Membership, predicate and range proofs let a holder prove facts about a file to a verifier who has only the ManifestRoot.',
        link: DOC_LINKS.selectiveDisclosure,
      },
    ],
    evidence: [
      {
        value: '71.70 MiB',
        label: 'OCI vault for 3 versions vs 116.90 MiB for three tar+zstd snapshots (−38.7%)',
        source: DOC_LINKS.realWorkloads,
      },
      {
        value: '10.58 / 10.01 MiB',
        label: 'vault update bytes per version (content dedupe inside changed files)',
        source: DOC_LINKS.realWorkloads,
      },
      {
        value: '0.74–0.91 s',
        label: 'vault restore vs 2.60–2.87 s for tar+zstd snapshots (≈3–4× faster; timings informational)',
        source: DOC_LINKS.realWorkloads,
      },
      {
        value: '12.25 MiB / 216.22 MiB',
        label: 'package-mirror and four-variant model vaults vs 13.89 MiB and 336.46 MiB tar+zstd',
        source: DOC_LINKS.realWorkloads,
      },
      {
        value: '2388 B',
        label: 'post-quantum hybrid X25519 + ML-KEM-768 envelope per recipient vs 116 B for v1; rotation touches no slab bytes',
        source: DOC_LINKS.cryptoErasure,
      },
    ],
    limits: [
      'Vault snapshot commit, read and prune APIs are library-level in v0.4.16; the CLI covers sealing, wrap/rotate, erase/verify-erasure, Shamir shares, EC packing/repair and single-image operations.',
      'Sealed containers cannot be frame-served: vault-level and per-drop sealing disable seekable frames.',
      '`verify --deep` needs slab bytes, and `--repair` rewrites slabs in place with local EC parity — it is refused for remote (--remote) slabs.',
      'Cryptographic erasure destroys keys only: slabs are not rewritten, metadata stays readable, shared drops become unreadable for every snapshot referencing them, backups and replicas must be erased too, and there is no secure-overwrite claim.',
      'Selective disclosure is not zero-knowledge: proofs reveal the claimed path, ancestor directory entry names, inline content of the claimed file (≤ the 4 KiB inline threshold) and adjacent metadata records in the revealed 1 KiB chunks.',
      'Real-workload numbers use balanced on a shared host; byte counts are exact and timings are informational.',
    ],
    useCases: ['backup-and-snapshots', 'long-term-archival', 'regulated-data'],
    docs: [DOC_LINKS.cryptoErasure, DOC_LINKS.selectiveDisclosure, DOC_LINKS.readApi, DOC_LINKS.realWorkloads, DOC_LINKS.longevity],
  },
  {
    slug: 'security-supply-chain',
    name: 'Security & supply-chain teams',
    shortName: 'Security & supply chain',
    tagline: 'Content-addressed, signed, reproducible images that verify offline.',
    summary:
      'For teams that have to prove an artifact is the one that was built: content addressing, a Merkle root over every section, offline signatures, deterministic images, pinned conformance vectors and selective disclosure. The default build is pure Rust with no network code and no C dependencies.',
    youAre: [
      'You publish build artifacts and want a root of trust that covers every byte.',
      'You need reproducible output and offline verification, including post-quantum signatures.',
      'You want to answer “is this file in the archive and does it meet a predicate?” without handing over the archive.',
      'You review dependency and license surfaces: no C by default, no GPL-3 anywhere in the tree.',
    ],
    capabilities: [
      {
        title: 'Content addressing and Merkle root',
        body:
          'Every drop is named BLAKE3(plaintext); the ManifestRoot is BLAKE3 over the ten 32-byte section hashes. `limni verify` recomputes the root; `limni verify --deep` re-hashes every drop.',
        link: { label: 'Manifest and Merkle root', href: '/spec/manifest/' },
      },
      {
        title: 'Signatures that verify offline',
        body:
          '`limni limn --sign-key` signs the ManifestRoot and writes a `.limsig` sidecar; `limni verify-sig --pubkey` and `limni extract --verify-key` fail closed on a mismatch. Ed25519 is the default (scheme 1); ML-DSA-65 / ML-DSA-87 (FIPS 204) are opt-in behind `signing-mldsa`. The CLI can also verify an offline Sigstore keyless `.limbundle` against trusted Fulcio / Rekor keys.',
        link: DOC_LINKS.formatStability,
      },
      {
        title: 'Reproducible images and conformance',
        body:
          'Honor `SOURCE_DATE_EPOCH` and `normalize_metadata` to make an unchanged tree rebuild byte-identically. The format has 235 SHA-256-pinned conformance vectors and an independent minimal reader (`limnifs-reader`) written from the spec only.',
        link: DOC_LINKS.vectors,
      },
      {
        title: 'Proofs without the archive',
        body:
          'Selective disclosure proofs (membership, predicate, range) verify against the ManifestRoot alone. `limni anchor` records the root in an OpenTimestamps-shaped proof checked offline against a Bitcoin block header; `limni por` spot-checks LMSK v2 frame commitments.',
        link: DOC_LINKS.selectiveDisclosure,
      },
    ],
    evidence: [
      {
        value: '10 sections',
        label: 'hashed into the 32-byte ManifestRoot: metadata, format header, feature flags, metadata reference, slab index, crypto params, EC params, DMS policy, delta linkage, history',
        source: { label: 'Manifest spec', href: '/spec/manifest/' },
      },
      {
        value: '235',
        label: 'declarative conformance vectors pinned by SHA-256, with a one-command verifier',
        source: DOC_LINKS.vectors,
      },
      {
        value: '0',
        label: 'external wire-format dependencies; default build has no network code and no C dependencies',
        source: DOC_LINKS.readme,
      },
      {
        value: 'ML-DSA-65 / ML-DSA-87',
        label: 'post-quantum manifest signatures (FIPS 204, categories 3/5), opt-in behind signing-mldsa',
        source: DOC_LINKS.readme,
      },
      {
        value: '116 B → 2388 B',
        label: 'classic vs hybrid post-quantum key-wrap envelope per recipient; rotation is envelope-only',
        source: DOC_LINKS.cryptoErasure,
      },
    ],
    limits: [
      'The internal security pre-audit for #491 landed in v0.4.15 (docs/security-audit-scope.md); a third-party external audit is still the v1.0 gate (#491).',
      'The signature covers the ManifestRoot through a sidecar (.limsig), not the container bytes; verify-sig recomputes the root from the image.',
      'Selective disclosure has no zero-knowledge machinery and reveals path, ancestor entry names, inline content and adjacent metadata records; proof predicates are evaluated on values the verifier can see.',
      'Post-quantum signatures and hybrid key wrap are opt-in feature flags; the default build emits Ed25519 / X25519 v1 envelopes.',
      'Timestamp anchoring is external state: limni anchor never contacts a network; the ops path and block header come from outside.',
      'Proof-of-replication is a spot check over opt-in LMSK v2 frame commitments (vault snapshots enable v2), not a full PoR protocol.',
    ],
    useCases: ['reproducible-builds', 'regulated-data', 'remote-and-cloud-reads'],
    docs: [DOC_LINKS.selectiveDisclosure, DOC_LINKS.anchoring, DOC_LINKS.por, DOC_LINKS.formatStability, DOC_LINKS.vectors],
  },
  {
    slug: 'embedded-edge-wasm',
    name: 'Embedded, edge & WebAssembly developers',
    shortName: 'Embedded, edge & WASM',
    tagline: 'A pure-Rust default build, a small-decode profile, and reader/creator ops in WebAssembly.',
    summary:
      'For developers shipping readers and image tooling beyond the server: air-gapped builds for constrained environments, an embedded profile with a tiny decode footprint, cross-platform release binaries, and a WebAssembly package that reads and creates images in memory.',
    youAre: [
      'You build for targets without a C toolchain or system libraries and need cargo build to be the whole build.',
      'You need a small decode footprint and bounded memory on constrained readers.',
      'You want to list, read, verify, diff or create .lim images in a browser, edge worker or JavaScript runtime.',
      'You ship on Linux (glibc or static musl), macOS, Windows or wasm32 from one codebase.',
    ],
    capabilities: [
      {
        title: 'Pure Rust, air-gapped default',
        body:
          'The workspace denies unsafe code, ships no C dependencies by default, and keeps every network or system capability behind an opt-in feature flag (http, http-tls, s3-auth, fuse, tar, xattr, key-wrap, key-wrap-pq, signing, signing-mldsa). Default builds have no network code.',
        link: DOC_LINKS.readme,
      },
      {
        title: 'Embedded and web profiles',
        body:
          'The embedded profile uses 16 KiB average chunks, a 1 MiB max drop, 64 KiB seekable frames, zstd Fastest / LZ4 and no solid groups or dictionaries. The web profile uses 32 KiB chunks and 64 KiB frames for a small decode unit.',
        link: DOC_LINKS.configuration,
      },
      {
        title: 'WebAssembly: reader, ops and creator',
        body:
          'limnifs-wasm (@limnifs/limni-wasm) opens packed images, runs deterministic list / cat / verify / stats / diff ops, and creates images from (path, bytes) entries via ImageBuilder — no filesystem, no threads, no clock. At 0.4.7 + #616 the wasm module built to 3.5 MiB raw / 1.25 MiB gzip before wasm-opt.',
        link: DOC_LINKS.wasmOps,
      },
      {
        title: 'Cross-platform release binaries',
        body:
          'Per-release limni binaries cover Linux x86_64 and aarch64 (glibc and static musl), macOS arm64 and Intel, and Windows x86_64 and ARM64. Every artifact executes a pack/extract round-trip smoke on its native runner before upload.',
        link: DOC_LINKS.releases,
      },
    ],
    evidence: [
      {
        value: '3.5 MiB / 1.25 MiB',
        label: 'limnifs-wasm bundle raw / gzip: 3,659,397 B / 1,307,121 B (0.4.7 + #616, wasm32-unknown-unknown, no wasm-opt)',
        source: DOC_LINKS.wasmOps,
      },
      {
        value: '16 KiB',
        label: 'embedded profile average chunk size (2–64 KiB), 1 MiB max drop, 64 KiB seekable frames',
        source: DOC_LINKS.configuration,
      },
      {
        value: '0',
        label: 'C dependencies and network code in the default build; unsafe code denied workspace-wide',
        source: DOC_LINKS.readme,
      },
      {
        value: '8 targets',
        label: 'release binaries: Linux x86_64/aarch64 glibc and musl, macOS arm64/x86_64, Windows x86_64/ARM64',
        source: DOC_LINKS.releases,
      },
    ],
    limits: [
      'The wasm reader accepts inline metadata only (no external metadata sidecars), has no layer or base-image resolution, no vault keys and no trained dictionaries; the creator writes regular files and directories only (no symlinks, xattrs, encryption or sparse images).',
      'The wasm creator offers max-speed and balanced profiles only, with solid groups off and the metadata codec pinned to LZ4 (no threads or clock on wasm32).',
      'There is no no_std build; the pure-Rust stack targets std platforms and wasm32-unknown-unknown.',
      'The http-tls feature pulls aws-lc-rs, which builds C/assembly; it is opt-in so default builds stay C-free.',
      'FUSE mount is Unix-only (Linux, macOS); Windows binaries do not mount.',
    ],
    useCases: ['image-distribution', 'remote-and-cloud-reads'],
    docs: [DOC_LINKS.wasmOps, DOC_LINKS.wasmReadme, DOC_LINKS.configuration, DOC_LINKS.releases],
  },
]

export const USE_CASES: UseCase[] = [
  {
    slug: 'model-distribution',
    name: 'Model & dataset distribution',
    shortName: 'Model distribution',
    tagline: 'Ship each checkpoint once. Serve every version and serialization.',
    summary:
      'Model weights dominate storage and egress: checkpoints are republished in several container formats, re-downloaded per release, and read from object storage. LimniFS stores content-defined chunks once, canonicalizes common model containers, and reads the archive lazily.',
    problem:
      'A checkpoint is usually published as a full archive per variant and per version. Most bytes are unchanged between versions, and two serializations of the same weights share most of their chunk bytes. Storage bills, egress, and cold-start latency scale with full copies — while a single-stream archive makes one tensor read decode everything.',
    capabilities: [
      {
        title: 'Content-defined dedupe across files, variants and snapshots',
        body:
          'FastCDC chunking plus DropId = BLAKE3(plaintext): identical chunks collapse to one drop before compression and stay identical across codecs, encryption and erasure coding.',
        link: { label: 'Identity', href: '/spec/identity/' },
      },
      {
        title: 'ml-xform canonicalization (codec 0x35)',
        body:
          'Parses safetensors, PyTorch zip and HDF5 checkpoints into one canonical tensor stream sorted by (name, shape, dtype), with a reconstruction section that restores the exact container bytes. Unparseable input is stored verbatim.',
        link: DOC_LINKS.mlXform,
      },
      {
        title: 'Tensor-level dedup and delta (opt-in, 0.4.16)',
        body:
          'Codec 0x39 (`ml-tensor-delta`, `MTD1`) writes safetensors, PyTorch zip, HDF5 and GGUF containers as per-tensor content-addressed drops and delta-encodes changed tensors against a base snapshot (XOR, float-dtype conversion, quantization-aware residuals). CLI: `limni limn --ml-tensor`, `limni layer --ml-tensor`; `--base` resolves the chain in extract, cat, cat-multi, tar and `verify --deep`. The default writer never emits 0x39.',
        link: DOC_LINKS.mlTensorDedup,
      },
      {
        title: 'Tiered profiles and staged compression',
        body:
          'balanced (default) folds 64 KiB chunks into 8 MiB zstd-6 solid-window groups; max-ratio adds shuffle+xz for weight bands and PPMd7 on ≥8 MiB non-binary solid groups; archive emits per-class adaptive LMSK v2 frames (4 MiB brotli-lw text / 2 MiB shuffle+zstd weight); max-ratio-seekable keeps 4 MiB LMSK v1 frames. Write fast, then `limni deepen` to max-ratio in place under unchanged DropIds.',
        link: DOC_LINKS.configuration,
      },
      {
        title: 'Fetch bytes, not archives',
        body:
          'Manifest-only images and --slab-uri-prefix locators resolve slab ranges over http(s), s3 and ipfs, with fetch budgets, mirror failover, a persistent disk cache and a lazy-pull TOC (`limni toc`) that maps each file to exact slab ranges.',
        link: DOC_LINKS.readApi,
      },
    ],
    evidence: [
      {
        value: '61.09%',
        label: 'plaintext dedupe across four Whisper-tiny serializations (576.46 MiB logical → 224.32 MiB unique)',
        source: DOC_LINKS.realWorkloads,
      },
      {
        value: '216.22 MiB',
        label: 'balanced vault for all four serializations vs 336.46 MiB tar+zstd (−35.7%) and 551.03 MiB standalone .lim images (−60.8%)',
        source: DOC_LINKS.realWorkloads,
      },
      {
        value: '7.90 MiB / 6.50 MiB',
        label: 'new bytes to add pytorch_model.bin / flax_model.msgpack to the vault vs ~84.1 MiB per fresh archive',
        source: DOC_LINKS.realWorkloads,
      },
      {
        value: '151,053,665 B',
        label: 'canonical tensor stream byte-identical across safetensors, PyTorch zip and HDF5 (167 tensors); byte-exact round trip',
        source: DOC_LINKS.mlXform,
      },
      {
        value: '77.45% / 43.01% / 85.11%',
        label: 'max-ratio gpt2 / whisper-tiny / resnet50 after shuffle+xz (scorecard, 2026-12-28)',
        source: DOC_LINKS.scorecard,
      },
      {
        value: '73.0% / 44.2% / 37.7%',
        label:
          'cumulative vault bytes vs the byte-chunk baseline with opt-in ml-tensor-delta: fine-tune (4 snapshots) / GGUF quantization (6 snapshots) / Whisper-tiny cross-container (3 snapshots); GGUF update bytes 20.3% and cross-container updates 0.15% of baseline (scorecard, 2026-12-31)',
        source: DOC_LINKS.scorecard,
      },
    ],
    commands: [
      {
        title: 'Archive a checkpoint (smallest) or bound random reads',
        code: `# archive tier — smallest output
limni limn ./checkpoint checkpoint.lim --profile max-ratio

# archive tier with bounded random reads (adaptive LMSK v2 frames)
limni limn ./checkpoint checkpoint-archive.lim --profile archive`,
      },
      {
        title: 'Tensor-level dedup and delta against a base snapshot',
        code: `# opt-in per-tensor drops (ml-tensor-delta, codec 0x39)
limni limn ./checkpoint-v2 checkpoint-v2.lim --ml-tensor
limni layer checkpoint-v2.lim ./checkpoint-v3 -o checkpoint-v3.lim --ml-tensor
limni verify checkpoint-v3.lim --deep --base checkpoint-v2.lim`,
      },
      {
        title: 'Write fast, deepen later',
        code: `limni limn ./checkpoint checkpoint.lim --profile balanced
limni deepen checkpoint.lim --profile max-ratio
limni verify checkpoint.lim --deep`,
      },
      {
        title: 'Publish remote slab locators and a lazy-pull index',
        code: `limni limn ./checkpoint checkpoint.lim --profile balanced \\
  --slab-uri-prefix s3://models-bucket/checkpoint

limni toc checkpoint.lim --out toc.json
limni cat checkpoint.lim --remote /config.json`,
      },
    ],
    limits: [
      'ml-xform makes canonical streams identical but keeps drop identity as BLAKE3 of the original container plaintext: cross-container chunk dedupe is not automatic in 0.4.x.',
      'Supported containers: safetensors, stored PyTorch zip state dicts and old-style HDF5; Flax msgpack, compressed zips, chunked HDF5 and HDF5 v2/v3 superblocks fall back to opaque storage.',
      'Vault snapshot commits are a library API in v0.4.16 — there is no CLI snapshot or vault-read command.',
      'max-ratio is the archive tier: slow create, and a cold random 8 KiB read decodes a solid group (1.14 s CPU on the python sample). Use archive / max-ratio-seekable for bounded reads: archive on bounded python trees is +1.54–1.95 pp at 21.4–35.5 ms cold, and −0.18 pp on a gpt2 slice at 7.3 ms (scorecard, 2026-12-31).',
      'ml-tensor-delta is opt-in: its base resolution is local-chain only, ONNX is not parsed, and GGUF names are not mapped to Hugging Face names (scorecard, 2026-12-31).',
      'Extract of one large variant can be slower than tar+zstd (0.52–0.85 s vs 0.27–0.51 s in the Whisper-tiny run); the win is stored bytes and transfer.',
      'Real-workload numbers use balanced on a shared host: byte counts exact, timings informational; the tar baseline is zstd -3.',
    ],
    audiences: ['ai-ml-infrastructure'],
    docs: [DOC_LINKS.mlXform, DOC_LINKS.mlTensorDedup, DOC_LINKS.realWorkloads, DOC_LINKS.configuration, DOC_LINKS.readApi, DOC_LINKS.lazyPullToc],
  },
  {
    slug: 'image-distribution',
    name: 'Software & image distribution',
    shortName: 'Image distribution',
    tagline: 'Filesystem images for applications, container layers, OS payloads and package mirrors.',
    summary:
      'Publish software trees as content-addressed images: applications, CI build artifacts, container layers, OS payloads and package mirrors. Layers store only new content, successive versions share drops, and clients fetch only the bytes a read touches.',
    problem:
      'Every release ships a full archive or a fresh layer blob even when 90% of the bytes are unchanged. Registry and CDN egress scale with full copies, small file changes are invisible to path-based diffs, and the formats people use for images are either not content-addressed, not signed, or not licensed for embedding.',
    capabilities: [
      {
        title: 'Layered images that share drops',
        body:
          'One .lim image packs a directory tree; `limni layer <base> <source> -o <out>` writes an image referencing the base’s drops and stores only new content. `--base` resolves the chain in extract, cat, cat-multi, tar and `verify --deep`; `limni diff` reports the tree operations between two images.',
        link: { label: 'Overlays and derivations', href: '/spec/overlays/' },
      },
      {
        title: 'OCI and EROFS export',
        body:
          '`limni export-oci` writes a local OCI image layout directory (config, tar layer, manifest) so a container runtime can fetch and verify the image by digest (requires the tar feature). `limni export-erofs` writes a deterministic plain-profile EROFS image, verified against fsck.erofs in CI.',
        link: DOC_LINKS.erofs,
      },
      {
        title: 'Profiles for every serving shape',
        body:
          'web: 32 KiB chunks, 64 KiB seekable frames, solid groups off. embedded: 16 KiB chunks, 1 MiB drops, 64 KiB frames. balanced: 8 MiB zstd-6 groups. max-ratio: smallest output. archive: per-class adaptive LMSK v2 frames; max-ratio-seekable: 4 MiB LMSK v1 frames.',
        link: DOC_LINKS.configuration,
      },
      {
        title: 'Lazy reads from any locator',
        body:
          'Read-only FUSE mount on Linux and macOS; manifest-only images over http(s), s3 and ipfs; and a lazy-pull TOC (`limni toc`) naming each file’s compressed slab ranges. Every fetched drop window is verified against its DropId.',
        link: DOC_LINKS.lazyPullToc,
      },
    ],
    evidence: [
      {
        value: '71.70 MiB',
        label: 'vault for three python:3.12.x-slim-bookworm layers (368.97 MiB logical) = 19.43%, vs 116.90 MiB tar+zstd and 135.76 MiB OCI blobs',
        source: DOC_LINKS.realWorkloads,
      },
      {
        value: '10.58 / 10.01 MiB',
        label: 'vault update per OCI version vs 45.39 / 45.40 MiB re-pulling all layers (4.3× / 4.5× smaller)',
        source: DOC_LINKS.realWorkloads,
      },
      {
        value: '12.25 MiB',
        label: 'package-mirror vault (30 crates × 3 snapshots; 77.51 MiB logical) vs 13.89 MiB tar+zstd',
        source: DOC_LINKS.realWorkloads,
      },
      {
        value: '1.93 s',
        label: 'create a 100k-file / 105 MB tree vs 104.7–108.4 s mksquashfs (54–56×)',
        source: DOC_LINKS.scorecard,
      },
      {
        value: '11.42% / 24.74% / 13.85% / 29.88%',
        label: 'balanced (default) after the 8 MiB ZSTD-6 solid-window groups: php / python / linux / silesia (scorecard, 2026-12-30)',
        source: DOC_LINKS.scorecard,
      },
      {
        value: '29.88%',
        label: 'Silesia at balanced vs squashfs-zstd15 29.74% — within 0.15 pp (scorecard, 2026-12-30)',
        source: DOC_LINKS.scorecard,
      },
      {
        value: '12/12',
        label: 'extract datasets at or below unsquashfs single-thread instructions retired (#383)',
        source: { label: 'Performance', href: '/performance/' },
      },
    ],
    commands: [
      {
        title: 'Pack, layer, and extract a chain',
        code: `# pack an application tree
limni limn ./my-app my-app.lim

# a layer over a base image — only new drops are stored
limni layer base.lim ./my-app-v2 -o layer-v2.lim --profile balanced
limni extract layer-v2.lim ./out --base base.lim`,
      },
      {
        title: 'Export for container runtimes and Linux kernels',
        code: `# local OCI image layout directory (requires the tar feature)
limni export-oci my-app.lim ./oci-layout

# deterministic plain-profile EROFS image
limni export-erofs my-app.lim my-app.erofs`,
      },
      {
        title: 'Mount read-only or serve lazily',
        code: `# FUSE mount (Linux/macOS; built with --features fuse)
limni mount my-app.lim /mnt/app

# lazy-pull index for a file-by-file HTTP client
limni toc my-app.lim --out toc.json`,
      },
    ],
    limits: [
      'export-oci requires a build with the tar feature and writes a local OCI image layout directory — it does not push to a registry.',
      'EROFS export is the plain uncompressed profile: no compression, no xattrs, no inline data, 4 KiB blocks, 64-byte extended inodes; images are static (no layer semantics); 32-bit block addressing supports up to 16 TiB.',
      'FUSE mount is read-only and Unix-only (Linux, macOS); Windows binaries do not mount.',
      'limni convert accepts tar / tar.gz / tgz; SquashFS and DwarFS inputs are detected and rejected because no reader for either ships.',
      'Composefs export is not part of the v0.4.16 CLI; EROFS plain images can be consumed by the kernel EROFS driver.',
      'Real-workload numbers use balanced on a shared host (byte counts exact, timings informational); on these datasets a path-based tar diff layer was smaller than the vault update (7.94 / 8.01 MiB) but has no content dedupe across snapshots.',
    ],
    audiences: ['platform-image-engineering', 'embedded-edge-wasm'],
    docs: [DOC_LINKS.erofs, DOC_LINKS.realWorkloads, DOC_LINKS.configuration, DOC_LINKS.lazyPullToc, DOC_LINKS.readApi],
  },
  {
    slug: 'backup-and-snapshots',
    name: 'Backup & versioned snapshots',
    shortName: 'Backup & snapshots',
    tagline: 'Many versions of a tree, stored once, restored fast.',
    summary:
      'Keep incremental snapshots of a directory tree in one flat vault: thin manifests point into shared slabs, content-defined chunks dedupe across versions and inside changed files, and restores verify every drop.',
    problem:
      'Snapshot tools store one full archive per version or rely on path-level diffs that miss changes inside large files. Encryption and integrity are bolted on separately, deleting one record means re-encrypting everything, and a corrupted slab loses the archive.',
    capabilities: [
      {
        title: 'Flat vault snapshots (spec §5.12)',
        body:
          'A shared slab namespace with a thin manifest per snapshot, O(1) snapshot lookup, and content-addressed drops stored once. Library entry points: `VaultStore`, `commit_vault_snapshot`, `VaultSlabSource`, `commit_vault_snapshot_with_drop_keys`.',
        link: DOC_LINKS.readApi,
      },
      {
        title: 'Encryption at rest',
        body:
          'XChaCha20-Poly1305 AEAD, HPKE X25519 key wrap, and opt-in hybrid X25519 + ML-KEM-768 envelopes. `limni wrap` / `limni rotate [--pq]` manage vault master key envelopes; `limni seal` / `limni open` encrypt standalone files.',
        link: DOC_LINKS.cryptoErasure,
      },
      {
        title: 'Erasure coding and self-healing',
        body:
          'Per-slab Reed-Solomon parity (`--ec-k`, `--ec-m`; `.ec` sidecars), offline `limni repair`, and `limni verify --deep --repair` to rebuild corrupted slabs from parity and re-verify. Shamir k-of-n shares ship as `limni shamir-split` / `limni shamir-combine`.',
        link: { label: 'Erasure coding', href: '/spec/erasure-coding/' },
      },
      {
        title: 'Per-file cryptographic erasure',
        body:
          'Per-drop key envelopes let `limni erase` destroy one file’s key material while every other drop stays readable, appending a hash-chained record to `erasure.log` (`limni verify-erasure`). The slab bytes are never rewritten.',
        link: DOC_LINKS.cryptoErasure,
      },
    ],
    evidence: [
      {
        value: '71.70 MiB',
        label: 'OCI vault for 3 versions vs 116.90 MiB for three tar+zstd snapshots (−38.7%)',
        source: DOC_LINKS.realWorkloads,
      },
      {
        value: '10.58 / 10.01 MiB',
        label: 'vault update bytes per version (content dedupe inside changed files)',
        source: DOC_LINKS.realWorkloads,
      },
      {
        value: '0.74–0.91 s',
        label: 'vault restore vs 2.60–2.87 s tar+zstd snapshots (≈3–4× faster; timings informational)',
        source: DOC_LINKS.realWorkloads,
      },
      {
        value: '12.25 MiB / 216.22 MiB',
        label: 'package-mirror and four-variant model vaults vs 13.89 MiB and 336.46 MiB tar+zstd',
        source: DOC_LINKS.realWorkloads,
      },
    ],
    commands: [
      {
        title: 'Pack with parity and sign the root',
        code: `# per-slab Reed-Solomon parity (k data + m parity shards) + signature sidecar
limni limn ./data data.lim --ec-k 4 --ec-m 2 --sign-key signing.pem

# verify every drop; --repair rebuilds from .ec parity when a slab is corrupt
limni verify data.lim --deep --repair`,
      },
      {
        title: 'Seal a file and split a key',
        code: `# standalone XChaCha20-Poly1305 file seal
limni seal report.tar report.tar.sealed <64-hex-key>
limni open report.tar.sealed report.tar <64-hex-key>

# Shamir k-of-n shares
limni shamir-split master.key --threshold 3 --shares 5`,
      },
      {
        title: 'Cryptographic erasure on a per-drop-key vault',
        code: `limni erase vault/snap.lim --path secret.bin
limni verify-erasure vault`,
      },
    ],
    limits: [
      'Vault snapshot commit, read and prune APIs are library-level in v0.4.16; the CLI covers seal/open, wrap/rotate, erase/verify-erasure, Shamir shares, EC packing/repair and single-image add/delete/turnover/compact.',
      'Sealed containers cannot be frame-served: vault-level and per-drop sealing disable seekable frames.',
      '`verify --deep` needs slab bytes; `--repair` rewrites slabs in place with local EC parity and is refused for remote (--remote) slabs.',
      'Cryptographic erasure is key destruction only: slabs are not rewritten, metadata stays readable, shared drops become unreadable for every snapshot that references them, copies/backups/replicas must be erased too, and there is no secure-overwrite claim.',
      'Real-workload numbers use balanced on a shared host; byte counts are exact, timings informational.',
    ],
    audiences: ['backup-archive', 'security-supply-chain'],
    docs: [DOC_LINKS.cryptoErasure, DOC_LINKS.readApi, DOC_LINKS.realWorkloads, DOC_LINKS.configuration],
  },
  {
    slug: 'long-term-archival',
    name: 'Long-term archival',
    shortName: 'Long-term archival',
    tagline: 'Small, durable, and readable by a third party decades from now.',
    summary:
      'For archives that must stay small, survive failed storage, and remain readable without this project’s code: deep compression profiles, staged deepening, per-slab erasure coding, and a frozen v1 specification with pinned conformance vectors and an independent reader.',
    problem:
      'A decade-long archive has three independent risks: storage cost and parity, media wear, and the format outliving its implementation. Compression chosen at write time is wasteful years later, but re-encoding traditionally changes every reference. And a reader that needs the original codebase is not an archive format.',
    capabilities: [
      {
        title: 'Archive-tier compression',
        body:
          'max-ratio uses 64 MiB solid groups with cross-group warm-start, xml-xform, shuffle+xz on weight bands, precomp-deflate / precomp-jpeg, metadata-xform and (v0.4.16) PPMd7 on ≥8 MiB non-binary solid groups. Scorecard 2026-12-31: enwik9 ≤19.6685% (0.24 pp ahead of brotli q11 lw), silesia 22.6421%, php 8.3726%, linux 9.9143%, python 20.1440%, gpt2 77.4483%.',
        link: DOC_LINKS.scorecard,
      },
      {
        title: 'Deepen in place, identity unchanged',
        body:
          '`limni deepen image.lim --profile max-ratio` recompresses drops under the target profile’s policy, keeping DropIds, metadata and slice maps exact; only strictly smaller representations replace existing ones, a history entry is appended, and interruption leaves the old image valid.',
        link: DOC_LINKS.configuration,
      },
      {
        title: 'Erasure coding and escrow',
        body:
          'Per-slab Reed-Solomon parity (`limni limn --ec-k --ec-m`) tolerates m corrupt shards per slab; `limni repair` / `limni verify --deep --repair` rebuild offline from `.ec` sidecars. Shamir k-of-n shares (`limni shamir-split` / `shamir-combine`) split a key across custodians.',
        link: { label: 'Erasure coding', href: '/spec/erasure-coding/' },
      },
      {
        title: 'Format longevity',
        body:
          'The v1 specification is frozen and versioned, 235 conformance vectors are SHA-256 pinned, a minimal independent reader (`limnifs-reader`, no dependency on limnifs-core) is written from the spec only, and the format-support policy states the readability window.',
        link: DOC_LINKS.longevity,
      },
    ],
    evidence: [
      {
        value: '19.67% / 22.64%',
        label:
          'max-ratio enwik9 (≤19.6685% with PPMd7, scorecard 2026-12-31) and Silesia (22.6421%, 2026-12-30); enwik9 0.24 pp ahead of brotli q11 lw 19.9103%, Silesia ahead of 7z -mx9 22.9967%',
        source: DOC_LINKS.scorecard,
      },
      {
        value: '235',
        label: 'SHA-256-pinned conformance vectors with a one-command verifier',
        source: DOC_LINKS.vectors,
      },
      {
        value: '0',
        label: 'dependencies on limnifs-core in limnifs-reader — it links only blake3 and omnizip decoders',
        source: DOC_LINKS.reader,
      },
      {
        value: '64 MiB',
        label: 'solid groups and 64 MiB text dictionary in max-ratio; archive emits per-class adaptive LMSK v2 frames (4 MiB brotli-lw text / 2 MiB shuffle+zstd weight) and max-ratio-seekable 4 MiB LMSK v1 frames',
        source: DOC_LINKS.configuration,
      },
    ],
    commands: [
      {
        title: 'Write fast, then deepen before cold storage',
        code: `limni limn ./archive archive.lim --profile balanced
limni deepen archive.lim --profile max-ratio
limni verify archive.lim --deep`,
      },
      {
        title: 'Archive with parity and verify the full image',
        code: `limni limn ./records records.lim --profile max-ratio --ec-k 4 --ec-m 2
limni verify records.lim --deep
limni repair records.lim`,
      },
      {
        title: 'Check the format against the pinned vectors',
        code: `cargo run -p limnifs-conformance --example spec_vectors -- --verify`,
      },
    ],
    limits: [
      'max-ratio trades create CPU and memory for size: peak RSS scales with cores × dictionary (bounded by LIMNIFS_SOLID_GROUP_MEMORY_BUDGET_MB, default half the installed RAM, 2–8 GiB), and a cold random 8 KiB read decodes a 64 MiB group (1.14 s CPU on the python sample). Use archive / max-ratio-seekable for bounded reads: archive on bounded python trees is +1.54–1.95 pp at 21.4–35.5 ms cold, and −0.18 pp on a gpt2 slice at 7.3 ms (scorecard, 2026-12-31).',
      'Deepening re-encodes plaintext slabs only; images with erasure-coding parity sidecars or AEAD-sealed slabs are rejected explicitly.',
      'On text corpora, brotli 1.2.1 -q 11 --large_window=30 still leads max-ratio on php (8.2849% vs 8.3726%, +0.088 pp), python (19.8659% vs 20.1440%, +0.278 pp) and linux (9.6155% vs 9.9143%, +0.299 pp); enwik9 is now ahead (≤19.6685% vs 19.9103%, −0.24 pp, PPMd7, scorecard 2026-12-31). Silesia and gpt2 are led by max-ratio.',
      'Images with drops above 64 MiB require a raised-ceiling reader (0.4.14+); readers ≤ 0.4.13 reject them.',
      'Format v1 is frozen; the internal security pre-audit landed in v0.4.15, and the third-party external audit is still the v1.0 gate (#491).',
    ],
    audiences: ['backup-archive', 'security-supply-chain'],
    docs: [DOC_LINKS.scorecard, DOC_LINKS.configuration, DOC_LINKS.formatStability, DOC_LINKS.longevity, DOC_LINKS.vectors],
  },
  {
    slug: 'remote-and-cloud-reads',
    name: 'Remote & cloud-first reads',
    shortName: 'Remote & cloud reads',
    tagline: 'Serve an image from object storage or a CDN and fetch only the bytes a read touches.',
    summary:
      'A manifest-only .lim image keeps the manifest locally and resolves slab bytes on demand through file, http(s), s3 or ipfs locators — under explicit fetch budgets, with failover, a persistent disk cache, and a lazy-pull TOC.',
    problem:
      'Pulling a multi-gigabyte image to read one file wastes bandwidth and cold-start time. Naive range reads re-fetch the same slab pages, a dead mirror stalls the client, and a malicious manifest can ask for unbounded byte ranges.',
    capabilities: [
      {
        title: 'Manifest-only images',
        body:
          '`limni limn --slab-uri-prefix <uri> --manifest-only` (or `limni export-manifest <image> --out m.lim --slab-uri-prefix <uri>`) rewrites the slab index with remote locators and recomputes the ManifestRoot. `ImageReader::open_manifest_only` parses the manifest and fetches only what a read touches.',
        link: DOC_LINKS.readApi,
      },
      {
        title: 'Locators with failover and TLS',
        body:
          'http:// (HttpLocator), https:// (opt-in http-tls: rustls + webpki-roots, private CAs via --ca-cert or HttpLocator::with_root_store), s3://bucket/key (opt-in s3-auth: AWS SigV4 over pure-Rust SHA-256/HMAC, env credentials, optional session token), ipfs://cid/path, or any custom scheme via the Locator trait. Mirrors fail over in manifest order with classified retry.',
        link: DOC_LINKS.customLocators,
      },
      {
        title: 'Bounded fetch and caching',
        body:
          'RemoteFetchBudget caps each request (max-fetch-bytes, default 64 MiB) and the reader lifetime (max-total-bytes, default 1 GiB) before any network I/O. `--cache-dir` + `--cache-max-bytes` (default 256 MiB) installs a content-addressed on-disk LRU cache; cache hits are served from disk and are not charged to the fetch budget. SIEVE drop and frame caches keep repeat windows zero-copy.',
        link: DOC_LINKS.readApi,
      },
      {
        title: 'Lazy-pull TOC and seekable frames',
        body:
          '`limni toc <image> --out toc.json` maps each file to exact compressed slab byte ranges; the locator sends one HTTP Range request per covering drop and verifies every window against its DropId. Seekable LMSK frames (~256 KiB in default profiles; 4 MiB brotli-lw text / 2 MiB shuffle+zstd weight frames in archive) bound a cold 8 KiB read to one frame.',
        link: DOC_LINKS.lazyPullToc,
      },
    ],
    evidence: [
      {
        value: '46.7 ms → 0.35 ms',
        label: 'first 8 KiB window on a 19.5 MiB LZ4 fixture: monolithic drop vs LMSK seekable container',
        source: DOC_LINKS.readPerformance,
      },
      {
        value: '0.2 MB/s → 29.6 MB/s',
        label: 'cold windowed read, monolithic vs seekable (frames decoded per window 1.03)',
        source: DOC_LINKS.readPerformance,
      },
      {
        value: '64 MiB / 1 GiB',
        label: 'default per-request and lifetime remote fetch budgets; over-ceiling requests fail closed before network I/O',
        source: DOC_LINKS.readApi,
      },
      {
        value: '256 MiB',
        label: 'default persistent cache cap (--cache-max-bytes); LRU eviction, content-addressed entries, atomic writes',
        source: DOC_LINKS.readApi,
      },
      {
        value: '21.4–35.5 ms · 7.3 ms',
        label:
          'cold 8 KiB read CPU on archive (per-class adaptive LMSK v2 frames): bounded python trees / gpt2 slice, vs 206 ms–1.1 s for whole-group max-ratio decode; archive ratio +1.54–1.95 pp on the python trees and −0.18 pp on the gpt2 slice (scorecard, 2026-12-31)',
        source: DOC_LINKS.scorecard,
      },
    ],
    commands: [
      {
        title: 'Publish a manifest-only image to object storage',
        code: `# emit remote locators beside the local file: locator, or write no local slabs
limni limn ./dataset dataset.lim --profile balanced \\
  --slab-uri-prefix s3://bucket/dataset --manifest-only

# rewrite an existing local image's manifest instead of re-packing
limni export-manifest dataset.lim --out dataset-remote.lim \\
  --slab-uri-prefix https://cdn.example.org/dataset`,
      },
      {
        title: 'Read through the remote locators',
        code: `limni ls dataset-remote.lim --remote
limni cat dataset-remote.lim --remote /path/to/file \\
  --cache-dir ./lim-cache --cache-max-bytes 268435456

# verify every drop over the remote path under the same budget
limni verify dataset-remote.lim --deep --remote`,
      },
      {
        title: 'Build a lazy-pull index',
        code: `limni toc dataset.lim --out toc.json`,
      },
    ],
    limits: [
      'http-tls is opt-in and pulls aws-lc-rs, which builds C/assembly; without it https:// locators fail closed with UnsupportedFeature (use plain-http gateways or a reverse proxy).',
      'Remote responses are bounded (v0.4.15): header line 16 KiB, headers 64 KiB, body 64 MiB (HttpLocator::with_max_response_bytes raises it), 206 capped at the requested range and error bodies at 64 KiB; max-fetch-bytes still bounds the requested range, so point manifest-only reads at trusted servers or bound at a proxy.',
      'Vault snapshots resolve locally through the vault index; a remote-first vault reader is not part of the v0.4.16 API (remote locators are recorded in vault records).',
      'The TOC reader refuses sealed (AEAD) drops and inline files; inline files are read through the image reader.',
      'Without --remote, verify --deep reports the remote requirement cleanly; with --remote it hashes every drop under the fetch budget, and --repair is refused for remote slabs.',
    ],
    audiences: ['platform-image-engineering', 'ai-ml-infrastructure', 'embedded-edge-wasm'],
    docs: [DOC_LINKS.readApi, DOC_LINKS.lazyPullToc, DOC_LINKS.customLocators, DOC_LINKS.readPerformance],
  },
  {
    slug: 'reproducible-builds',
    name: 'Reproducible builds & verification',
    shortName: 'Reproducible builds',
    tagline: 'Same tree, same bytes; every claim verifiable offline from the ManifestRoot.',
    summary:
      'Make an image byte-identical across rebuilds, sign its Merkle root, verify every drop offline, prove membership or byte ranges without shipping the archive, and check the format against pinned vectors and an independent reader.',
    problem:
      'Supply-chain claims only mean something if a consumer can check them without trusting the producer: the build must be reproducible, the digest must cover every byte, signatures must verify offline, and proofs must not require handing over the whole archive.',
    capabilities: [
      {
        title: 'Deterministic writer',
        body:
          'With source_date_epoch (or the SOURCE_DATE_EPOCH environment variable) and normalize_metadata, an unchanged tree rebuilds byte-identically: mtimes are pinned, uid/gid become 0, permissions canonicalize. Dedicated determinism tests cover reproducible imaging and deterministic phases.',
        link: DOC_LINKS.configuration,
      },
      {
        title: 'Signed Merkle root, verified offline',
        body:
          '`limni verify` recomputes the ManifestRoot from the ten section hashes and the metadata blob; `limni limn --sign-key` writes a `.limsig` sidecar over it; `limni verify-sig --pubkey` and `limni extract --verify-key` fail closed on mismatch. Ed25519 (default) and ML-DSA-65/87 (opt-in).',
        link: { label: 'Cryptography spec', href: '/spec/crypto/' },
      },
      {
        title: 'Independent conformance',
        body:
          '235 conformance vectors pinned by SHA-256, a one-command verifier, the Python reference reader (`limnifs-py`) and the minimal `limnifs-reader` written from the spec only. The wasm package exposes a `verify` op over image bytes.',
        link: DOC_LINKS.vectors,
      },
      {
        title: 'Selective disclosure and timestamp proofs',
        body:
          '`limni prove` emits membership and predicate proofs (`size<=N`, `hash-prefix`); `limni prove-range` emits range proofs over 1 KiB BLAKE3 leaf chunks. `limni anchor` records the root in an OpenTimestamps-shaped proof verified offline against a Bitcoin block header; `limni por` spot-checks LMSK v2 frame commitments.',
        link: DOC_LINKS.selectiveDisclosure,
      },
    ],
    evidence: [
      {
        value: '10 × 32 B',
        label: 'section hashes hashed as BLAKE3("limnifs/v1" || ten section hashes) to the ManifestRoot',
        source: { label: 'Manifest spec', href: '/spec/manifest/' },
      },
      {
        value: '235',
        label: 'conformance vectors, each encoded manifest pinned by SHA-256',
        source: DOC_LINKS.vectors,
      },
      {
        value: 'byte-identical',
        label: 'output for an unchanged tree with source_date_epoch + normalize_metadata set',
        source: DOC_LINKS.configuration,
      },
      {
        value: '12/12',
        label: 'extract datasets at or below unsquashfs single-thread instructions retired (#383)',
        source: { label: 'Performance', href: '/performance/' },
      },
    ],
    commands: [
      {
        title: 'Reproducible, signed image',
        code: `export SOURCE_DATE_EPOCH=1735689600
limni limn ./tree tree.lim --sign-key signing.pem
limni verify tree.lim
limni verify-sig tree.lim --pubkey signing-pub.pem`,
      },
      {
        title: 'Deep verification and repair from parity',
        code: `limni verify tree.lim --deep
limni verify tree.lim --deep --repair   # requires --ec-k/--ec-m parity sidecars`,
      },
      {
        title: 'Prove one file without shipping the image',
        code: `limni prove tree.lim --path /etc/hello.txt --out proof.json
limni prove-verify proof.json --root <64-hex-manifest-root>

limni prove-range tree.lim --path /var/lib/app.db \\
  --offset 1048576 --length 4096 --out range.json
limni verify-range range.json --root <64-hex-manifest-root> --out range.bin`,
      },
      {
        title: 'Verify the pinned conformance vectors',
        code: `cargo run -p limnifs-conformance --example spec_vectors -- --verify`,
      },
    ],
    limits: [
      'Determinism holds for the same input, config and parameters; default metadata captures real host mtimes unless source_date_epoch / normalize_metadata are set.',
      'The signature is a .limsig sidecar over the ManifestRoot, not an embedded container signature; verify-sig recomputes the root from the image.',
      'Selective disclosure is not zero-knowledge: it reveals the path, ancestor directory entry names, inline content of the claimed file (≤ 4 KiB) and adjacent metadata records in the 1 KiB chunks; a file range proof reveals the range and its covering drop chunks.',
      'Timestamp anchoring is external state: limni anchor never contacts a network — the ops path and block header come from outside — and limni verify reports pending proofs as pending.',
      'Proof-of-replication is a spot check over opt-in LMSK v2 commitments (vault snapshots enable v2), not a full PoR protocol.',
      'The internal security pre-audit for #491 landed in v0.4.15 (docs/security-audit-scope.md); a third-party external audit is still the v1.0 gate (#491).',
    ],
    audiences: ['security-supply-chain', 'platform-image-engineering'],
    docs: [DOC_LINKS.selectiveDisclosure, DOC_LINKS.anchoring, DOC_LINKS.configuration, DOC_LINKS.vectors, DOC_LINKS.formatStability],
  },
  {
    slug: 'regulated-data',
    name: 'Regulated data & sovereign deployments',
    shortName: 'Regulated & sovereign',
    tagline: 'Air-gapped builds, post-quantum envelopes, and per-file cryptographic erasure.',
    summary:
      'For deployments that cannot depend on the network or on C toolchains, and for data with retention and disclosure obligations: a pure-Rust air-gapped default build, opt-in post-quantum key wrap and signatures, per-drop key destruction for right-to-be-forgotten, and selective disclosure for audits.',
    problem:
      'Sovereign and regulated deployments must build offline, know exactly which capabilities are compiled in, survive “harvest now, decrypt later” threats, and answer two opposing obligations: destroy one record on request, while proving to an auditor that another record exists without handing over the archive.',
    capabilities: [
      {
        title: 'Air-gapped, capability-flagged default build',
        body:
          'The default cargo build has no network code, no C dependencies and no system libraries; unsafe code is denied workspace-wide. Every outside-world capability is an explicit feature: http, http-tls, s3-auth, fuse, tar, xattr, key-wrap, key-wrap-pq, signing, signing-mldsa.',
        link: DOC_LINKS.readme,
      },
      {
        title: 'Post-quantum key wrap and signatures',
        body:
          'Opt-in key-wrap-pq wraps vault keys and per-drop .lkey files to hybrid X25519 + ML-KEM-768 (FIPS 203) envelopes, version 2, using the MLKEM768-X25519 combiner; keygen 88.9 µs, wrap 165.1 µs, unwrap 124.5 µs (arm64 release, 300 iterations). signing-mldsa adds ML-DSA-65/87 (FIPS 204) manifest signatures. Older readers reject v2 cleanly with UnsupportedFeature.',
        link: DOC_LINKS.cryptoErasure,
      },
      {
        title: 'Cryptographic erasure with an audit trail',
        body:
          'Per-drop key envelopes let `limni erase --path` destroy a file’s key material while the rest of the vault stays readable, appending a hash-chained record to `erasure.log`; `limni verify-erasure` checks the chain and that no recorded envelope remains. The library entry point `erase_drops` erases by drop id.',
        link: DOC_LINKS.cryptoErasure,
      },
      {
        title: 'Selective disclosure for auditors',
        body:
          'Membership, predicate (`size<=N`, `hash-prefix=`) and range proofs verify against only the ManifestRoot — no image, no slabs. Verifier CLI: `limni prove-verify`, `limni verify-range`.',
        link: DOC_LINKS.selectiveDisclosure,
      },
    ],
    evidence: [
      {
        value: '2388 B vs 116 B',
        label: 'hybrid X25519 + ML-KEM-768 envelope per recipient vs classic v1; rotation is envelope-only (< 8 KiB for two recipients)',
        source: DOC_LINKS.cryptoErasure,
      },
      {
        value: '88.9 / 165.1 / 124.5 µs',
        label: 'hybrid v2 keygen / wrap / unwrap (release, arm64, 300 iterations); v1 wrap 106.7 µs, unwrap 71.8 µs',
        source: DOC_LINKS.cryptoErasure,
      },
      {
        value: '0',
        label: 'network code and C dependencies in the default build; unsafe denied workspace-wide',
        source: DOC_LINKS.readme,
      },
      {
        value: '235',
        label: 'SHA-256-pinned conformance vectors for independent verification',
        source: DOC_LINKS.vectors,
      },
    ],
    commands: [
      {
        title: 'Hybrid post-quantum vault envelopes',
        code: `# write envelope version 2 (X25519 + ML-KEM-768) to recipients
limni wrap ./vault --key <64-hex-key> --recipient <hybrid-pubkey> --pq

# rotate an existing vault.key to hybrid recipients (no slab bytes touched)
limni rotate ./vault --identity <seed> --recipient <hybrid-pubkey> --pq`,
      },
      {
        title: 'Post-quantum manifest signature',
        code: `# requires a build with --features signing-mldsa
limni sign-keygen --scheme mldsa --out-dir ./keys
limni limn ./tree tree.lim --sign-key ./keys/signing-ml-dsa-65.pem
limni verify-sig tree.lim --pubkey ./keys/signing-ml-dsa-65-pub.pem`,
      },
      {
        title: 'Erase one file, prove another',
        code: `limni erase vault/snap.lim --path secret.bin
limni verify-erasure vault

limni prove vault/snap.lim --path /records/audit.csv \\
  --predicate 'size<=1048576' --out proof.json
limni prove-verify proof.json --root <64-hex-manifest-root>`,
      },
    ],
    limits: [
      'Post-quantum signatures and hybrid envelopes are opt-in behind key-wrap-pq and signing-mldsa; the default build writes Ed25519 / X25519 v1 envelopes.',
      'Cryptographic erasure is key destruction only: slabs are not rewritten, metadata (paths, sizes, drop ids) stays readable, shared drops become unreadable for every snapshot that references them, backups/replicas/mirrors must be erased too, and there is no secure-overwrite claim.',
      'Selective disclosure is not zero-knowledge: predicates are evaluated on values the verifier sees, ancestor directory entries are listed, and a metadata blob that fits in one 1 KiB chunk is revealed whole.',
      'A proof binds the range it declares — pass --offset/--length to pin it; slice-backed files commit per-drop IDs, not a whole-file BLAKE3 digest.',
      'The internal security pre-audit for #491 landed in v0.4.15 (docs/security-audit-scope.md); a third-party external audit is still the v1.0 gate (#491). The hybrid PQ combiner follows the published drafts cited in docs/cryptographic-erasure.md.',
    ],
    audiences: ['security-supply-chain', 'backup-archive'],
    docs: [DOC_LINKS.cryptoErasure, DOC_LINKS.selectiveDisclosure, DOC_LINKS.readme, DOC_LINKS.formatStability],
  },
]

export function getAudience(slug: string): Audience | undefined {
  return AUDIENCES.find((a) => a.slug === slug)
}

export function getUseCase(slug: string): UseCase | undefined {
  return USE_CASES.find((u) => u.slug === slug)
}
