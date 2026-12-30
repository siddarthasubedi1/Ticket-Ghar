import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const CARDS = "main article, main .card, main a.group, main a.lift";

export default function useEffects() {
    const { pathname } = useLocation();

    // Cursor spotlight, 3D tilt on clickable cards, and button ripple
    useEffect(() => {
        const fine = window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)");
        const move = (e) => {
            const card = fine.matches && e.target.closest(CARDS);
            if (!card) return;
            const r = card.getBoundingClientRect();
            const x = e.clientX - r.left, y = e.clientY - r.top;
            card.style.setProperty("--x", `${x}px`);
            card.style.setProperty("--y", `${y}px`);
            if (card.matches("a")) card.style.transform = `perspective(800px) rotateX(${(0.5 - y / r.height) * 9}deg) rotateY(${(x / r.width - 0.5) * 9}deg) translateY(-6px)`;
        };
        const out = (e) => {
            const link = e.target.closest("a.group, a.lift");
            if (link && !link.contains(e.relatedTarget)) link.style.transform = "";
        };
        const press = (e) => {
            const btn = e.target.closest(".btn, .btn-navy");
            if (!btn) return;
            const r = btn.getBoundingClientRect();
            btn.style.setProperty("--x", `${e.clientX - r.left}px`);
            btn.style.setProperty("--y", `${e.clientY - r.top}px`);
            btn.classList.remove("rippling");
            void btn.offsetWidth;
            btn.classList.add("rippling");
        };
        document.addEventListener("pointermove", move);
        document.addEventListener("pointerout", out);
        document.addEventListener("pointerdown", press);
        return () => {
            document.removeEventListener("pointermove", move);
            document.removeEventListener("pointerout", out);
            document.removeEventListener("pointerdown", press);
        };
    }, []);

    // Reveal cards as they scroll into view, including ones loaded later from the API
    useEffect(() => {
        const main = document.querySelector("main");
        if (!main || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const seen = new WeakSet();
        const io = new IntersectionObserver((entries) => {
            entries.filter((e) => e.isIntersecting).forEach((e, i) => {
                io.unobserve(e.target);
                e.target.animate([{ opacity: 0, translate: "0 36px" }, { opacity: 1, translate: "0 0" }], { duration: 600, delay: i * 90, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" });
            });
        });
        const scan = () => main.querySelectorAll(CARDS).forEach((el) => { if (!seen.has(el)) { seen.add(el); io.observe(el); } });
        scan();
        const mo = new MutationObserver(scan);
        mo.observe(main, { childList: true, subtree: true });
        return () => { io.disconnect(); mo.disconnect(); };
    }, [pathname]);
}
