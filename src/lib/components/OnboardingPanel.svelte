<script lang="ts">
	let { onclose }: { onclose: () => void } = $props();
</script>

<div class="onboarding-backdrop" role="presentation">
	<div
		class="onboarding-card"
		role="dialog"
		aria-modal="true"
		aria-labelledby="onboarding-title"
	>
		<div class="onboarding-topline"><span>SP-404 MKII / LIVE FX</span><span>QUICK START 01</span></div>
		<div class="onboarding-hero">
			<div>
				<p class="eyebrow">TOUCH PERFORMANCE INSTRUMENT</p>
				<h2 id="onboarding-title">Touch the sound.</h2>
				<p class="intro-copy">Every effect pad is a small Kaoss-style surface. Choose a bus, press an effect, then move your finger inside it.</p>
			</div>
			<div class="hero-orbit" aria-hidden="true"><span></span><i></i></div>
		</div>

		<div class="onboarding-steps">
			<article>
				<span>01</span>
				<strong>Choose a layer</strong>
				<p>Bus 1–4 or Input keeps its own live effect chain.</p>
			</article>
			<article>
				<span>02</span>
				<strong>Press a pad</strong>
				<p>Each pad remembers its own Ctrl 1–6 settings.</p>
			</article>
			<article>
				<span>03</span>
				<strong>Move and perform</strong>
				<p>XY maps to controls; two fingers add distance and pressure.</p>
			</article>
		</div>

		<div class="onboarding-footer">
			<div><span class="footer-dot"></span><span>Audio Link is optional — Ctrl Spectrum works immediately.</span></div>
			<button type="button" onclick={onclose}>START PLAYING <span>→</span></button>
		</div>
	</div>
</div>

<style>
	.onboarding-backdrop { position: fixed; z-index: 40; inset: 0; display: grid; place-items: center; padding: 20px; background: rgba(15, 9, 8, 0.72); backdrop-filter: blur(14px); }
	.onboarding-card { width: min(760px, 100%); overflow: hidden; border: 1px solid rgba(244, 202, 40, 0.34); border-radius: 22px; background: linear-gradient(145deg, rgba(54, 31, 26, 0.98), rgba(24, 16, 16, 0.98)); color: #f9eee8; box-shadow: 0 30px 100px rgba(0,0,0,0.44); animation: onboarding-in 260ms ease both; }
	.onboarding-topline { display: flex; justify-content: space-between; gap: 16px; padding: 14px 18px; border-bottom: 1px solid rgba(255,255,255,0.1); color: #967f77; font: 700 0.58rem/1 'SFMono-Regular', Consolas, monospace; letter-spacing: 0.1em; }
	.onboarding-topline span:last-child { color: #a7f3c1; }
	.onboarding-hero { position: relative; display: flex; justify-content: space-between; gap: 30px; min-height: 220px; padding: 30px 32px 24px; overflow: hidden; }
	.onboarding-hero::after { position: absolute; inset: auto -15% -70% 20%; height: 260px; content: ''; background: radial-gradient(circle, rgba(244,202,40,0.18), transparent 68%); pointer-events: none; }
	.eyebrow { margin: 0 0 12px; color: #a48d83; font: 700 0.64rem/1 'SFMono-Regular', Consolas, monospace; letter-spacing: 0.12em; }
	h2 { max-width: 430px; margin: 0; color: #fff7ef; font-size: clamp(2.2rem, 7vw, 4.4rem); line-height: 0.92; letter-spacing: -0.07em; }
	.intro-copy { max-width: 440px; margin: 20px 0 0; color: #c4ada3; font-size: 0.98rem; line-height: 1.55; }
	.hero-orbit { position: relative; flex: 0 0 170px; align-self: center; width: 170px; aspect-ratio: 1; border: 1px solid rgba(244,202,40,0.28); border-radius: 50%; background: radial-gradient(circle, rgba(244,202,40,0.17), transparent 60%); box-shadow: 0 0 42px rgba(244,202,40,0.13); transform: rotate(-18deg); }
	.hero-orbit::before, .hero-orbit::after { position: absolute; inset: 15%; content: ''; border: 1px solid rgba(255,255,255,0.18); border-radius: 50%; transform: rotate(58deg) scaleX(0.52); }
	.hero-orbit::after { inset: 25% 7%; transform: rotate(-32deg) scaleX(0.42); border-color: rgba(244,202,40,0.58); }
	.hero-orbit span { position: absolute; inset: 43%; border: 1px solid #a7f3c1; border-radius: 50%; background: #a7f3c1; box-shadow: 0 0 30px #a7f3c1; }
	.hero-orbit i { position: absolute; top: 13%; left: 50%; width: 5px; height: 5px; border-radius: 50%; background: #fff3a1; box-shadow: 0 0 12px #fff3a1; }
	.onboarding-steps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; padding: 0 32px 26px; }
	.onboarding-steps article { min-height: 112px; padding: 14px; border: 1px solid rgba(255,255,255,0.09); border-radius: 12px; background: rgba(255,255,255,0.035); }
	.onboarding-steps span { color: #a7f3c1; font: 800 0.58rem/1 'SFMono-Regular', Consolas, monospace; letter-spacing: 0.08em; }
	.onboarding-steps strong { display: block; margin-top: 16px; color: #f8e9df; font-size: 0.84rem; }
	.onboarding-steps p { margin: 7px 0 0; color: #9c8780; font-size: 0.72rem; line-height: 1.35; }
	.onboarding-footer { display: flex; align-items: center; justify-content: space-between; gap: 18px; padding: 16px 32px; border-top: 1px solid rgba(255,255,255,0.1); background: rgba(0,0,0,0.14); }
	.onboarding-footer > div { display: flex; align-items: center; gap: 8px; color: #8d7770; font-size: 0.7rem; }
	.footer-dot { width: 7px; height: 7px; border-radius: 50%; background: #8de6a8; box-shadow: 0 0 10px #8de6a8; }
	.onboarding-footer button { padding: 11px 15px; border: 1px solid #a7f3c1; border-radius: 9px; background: #a7f3c1; color: #082018; font: 800 0.68rem/1 'SFMono-Regular', Consolas, monospace; letter-spacing: 0.06em; cursor: pointer; }
	.onboarding-footer button span { margin-left: 8px; font-size: 1rem; }
	.onboarding-footer button:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
	@keyframes onboarding-in { from { opacity: 0; transform: translateY(12px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
	@media (max-width: 650px) { .onboarding-backdrop { padding: 10px; align-items: end; } .onboarding-hero { min-height: auto; padding: 24px 20px 20px; } .hero-orbit { flex-basis: 100px; width: 100px; } .onboarding-steps { grid-template-columns: 1fr; padding: 0 20px 18px; } .onboarding-steps article { min-height: auto; } .onboarding-steps strong { margin-top: 10px; } .onboarding-footer { align-items: flex-start; flex-direction: column; padding: 14px 20px 20px; } .onboarding-footer button { width: 100%; } }
</style>
