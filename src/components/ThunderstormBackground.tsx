import React, { useEffect, useRef } from "react";

interface ThunderstormBackgroundProps {
  intensity?: "low" | "medium" | "high";
  enabled?: boolean;
  themeColor?: string;
  overlayOpacity?: number;
}

const colorMap: Record<string, { main: string, dim: string, glow: string }> = {
  red: { main: "255, 100, 100", dim: "50, 0, 0", glow: "255, 0, 0" },
  blue: { main: "100, 150, 255", dim: "0, 10, 50", glow: "0, 50, 255" },
  teal: { main: "100, 255, 220", dim: "0, 40, 40", glow: "13, 148, 136" },
  purple: { main: "200, 100, 255", dim: "30, 0, 50", glow: "126, 34, 206" },
  yellow: { main: "255, 255, 150", dim: "40, 40, 0", glow: "234, 179, 8" },
  orange: { main: "255, 180, 100", dim: "50, 20, 0", glow: "234, 88, 12" },
  white: { main: "255, 255, 255", dim: "40, 40, 40", glow: "255, 255, 255" },
  cyan: { main: "100, 255, 255", dim: "0, 40, 50", glow: "6, 182, 212" },
};

export const ThunderstormBackground: React.FC<ThunderstormBackgroundProps> = ({ 
  intensity = "medium", 
  enabled = true,
  themeColor = "red",
  overlayOpacity = 0.08
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const colors = colorMap[themeColor] || colorMap.red;

  useEffect(() => {
    if (!enabled || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };

    window.addEventListener("resize", resize);
    resize();

    // Thunderstorm state
    const lightnings: Lightning[] = [];
    const clouds: Cloud[] = [];
    
    class Lightning {
      segments: Array<{ x: number, y: number }> = [];
      alpha: number = 1;
      width: number;
      branches: Lightning[] = [];
      
      constructor(x: number, y: number, angle: number, length: number, width: number, depth: number) {
        this.width = width;
        this.generate(x, y, angle, length, depth);
      }

      generate(x: number, y: number, angle: number, length: number, depth: number) {
        let curX = x;
        let curY = y;
        this.segments.push({ x, y });

        for (let i = 0; i < 20; i++) {
          const step = length / 20;
          const noise = (Math.random() - 0.5) * 0.8;
          curX += Math.cos(angle + noise) * step;
          curY += Math.sin(angle + noise) * step;
          this.segments.push({ x: curX, y: curY });

          // Branching logic
          if (depth > 0 && Math.random() < 0.1) {
            this.branches.push(new Lightning(
              curX, 
              curY, 
              angle + (Math.random() - 0.5) * 1.5, 
              length * 0.6, 
              this.width * 0.5, 
              depth - 1
            ));
          }
        }
      }

      draw(context: CanvasRenderingContext2D) {
        if (this.alpha <= 0) return;
        
        context.shadowBlur = 15;
        context.shadowColor = `rgba(${colors.glow}, 0.8)`;
        context.strokeStyle = `rgba(${colors.main}, ${this.alpha})`;
        context.lineWidth = this.width;
        context.lineJoin = "round";
        context.lineCap = "round";

        context.beginPath();
        context.moveTo(this.segments[0].x, this.segments[0].y);
        for (const seg of this.segments) {
          context.lineTo(seg.x, seg.y);
        }
        context.stroke();

        for (const branch of this.branches) {
          branch.alpha = this.alpha;
          branch.draw(context);
        }
      }

      update() {
        this.alpha -= 0.05;
      }
    }

    class Cloud {
      x: number;
      y: number;
      size: number;
      speed: number;
      opacity: number;
      
      constructor() {
        this.x = Math.random() * width;
        this.y = Math.random() * height * 0.6;
        this.size = 200 + Math.random() * 400;
        this.speed = 0.2 + Math.random() * 0.5;
        this.opacity = 0.05 + Math.random() * 0.1;
      }

      update() {
        this.x += this.speed;
        if (this.x > width + this.size) this.x = -this.size;
      }

      draw(context: CanvasRenderingContext2D) {
        const gradient = context.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size);
        gradient.addColorStop(0, `rgba(${colors.dim}, ${this.opacity})`);
        gradient.addColorStop(1, "transparent");
        context.fillStyle = gradient;
        context.fillRect(this.x - this.size, this.y - this.size, this.size * 2, this.size * 2);
      }
    }

    // Initialize clouds
    for (let i = 0; i < 15; i++) clouds.push(new Cloud());

    let lastStrike = Date.now();
    const getStrikeDelay = () => {
      const base = intensity === "low" ? 5000 : intensity === "medium" ? 3000 : 1500;
      return base + Math.random() * 3000;
    };
    let nextStrikeDelay = getStrikeDelay();

    const render = () => {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      
      // Draw clouds (parallax backgrounds)
      for (const cloud of clouds) {
        cloud.update();
        cloud.draw(ctx);
      }

      // Strike logic
      if (Date.now() - lastStrike > nextStrikeDelay) {
        const startX = Math.random() * width;
        const mainLightning = new Lightning(startX, 0, Math.PI / 2, height, 4, 2);
        lightnings.push(mainLightning);
        
        lastStrike = Date.now();
        nextStrikeDelay = getStrikeDelay();

        // Subtle flash effect
        if (flashRef.current) {
          flashRef.current.style.opacity = intensity === "high" ? "0.15" : "0.08";
          setTimeout(() => {
            if (flashRef.current) flashRef.current.style.opacity = "0";
          }, 100);
        }
      }

      // Draw lightnings
      for (let i = lightnings.length - 1; i >= 0; i--) {
        lightnings[i].draw(ctx);
        lightnings[i].update();
        if (lightnings[i].alpha <= 0) lightnings.splice(i, 1);
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [enabled, intensity, themeColor, colors]);

  return (
    <div className="fixed inset-0 pointer-events-none z-[-1] overflow-hidden bg-black">
      {/* Dark overlay for readability - controlled by overlayOpacity prop */}
      <div 
        className="absolute inset-0 bg-black z-[1]" 
        style={{ opacity: overlayOpacity }}
      />
      
      {/* Flash effect div */}
      <div 
        ref={flashRef}
        style={{ backgroundColor: `rgb(${colors.glow})` }}
        className="absolute inset-0 opacity-0 transition-opacity duration-300 z-[2] mix-blend-screen"
      />

      <canvas 
        ref={canvasRef}
        className="absolute inset-0 opacity-80"
      />
      
      {/* Ambient Glow */}
      <div 
        className="absolute top-0 left-0 w-full h-[50vh] bg-gradient-to-b from-brand-red/10 to-transparent" 
        style={{ '--brand-red': `rgb(${colors.glow})` } as any}
      />
    </div>
  );
};
