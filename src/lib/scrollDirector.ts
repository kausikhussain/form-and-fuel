import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

/**
 * Single coordinated scroll & animation clock.
 * Lenis smooths mouse-wheel input on desktop only; touch devices retain native momentum.
 * Reduced motion disables interpolation entirely.
 */
class ScrollDirector {
  private lenis: Lenis | null = null;
  private tickerFn: ((time: number) => void) | null = null;
  private initialized = false;
  private isTouch = false;
  private reducedMotion = false;

  public init(reducedMotion: boolean): void {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;
    this.reducedMotion = reducedMotion;
    this.isTouch = window.matchMedia('(pointer: coarse)').matches;

    if (!this.reducedMotion && !this.isTouch) {
      this.lenis = new Lenis({
        duration: 1.05,
        easing: (t: number) => 1 - Math.pow(1 - t, 4),
        orientation: 'vertical',
        gestureOrientation: 'vertical',
        smoothWheel: true,
        syncTouch: false,
      });

      this.lenis.on('scroll', () => {
        ScrollTrigger.update();
      });

      this.tickerFn = (time: number) => {
        this.lenis?.raf(time * 1000);
      };
      gsap.ticker.add(this.tickerFn);
      gsap.ticker.lagSmoothing(0);
    }
  }

  public scrollToY(y: number, immediate = false): void {
    const target = Math.max(0, y);
    if (this.lenis && !this.reducedMotion) {
      this.lenis.scrollTo(target, { immediate, duration: immediate ? 0 : 0.9 });
    } else {
      window.scrollTo({ top: target, behavior: immediate || this.reducedMotion ? 'auto' : 'smooth' });
    }
  }

  public scrollToId(id: string, offset = 0): void {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('bayline:prefetch-section', { detail: { id } }));
    }
    const el = document.getElementById(id);
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY + offset;
    this.scrollToY(y, this.reducedMotion);
  }

  public getScrollY(): number {
    return this.lenis ? this.lenis.scroll : window.scrollY;
  }

  public pause(): void {
    this.lenis?.stop();
  }

  public resume(): void {
    this.lenis?.start();
  }

  public destroy(): void {
    if (this.tickerFn) {
      gsap.ticker.remove(this.tickerFn);
      this.tickerFn = null;
    }
    this.lenis?.destroy();
    this.lenis = null;
    this.initialized = false;
  }
}

export const scrollDirector = new ScrollDirector();
