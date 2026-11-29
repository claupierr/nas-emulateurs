/* Dessins SVG des consoles et icônes.
 * Module de la page (static/js/consoles/dessins.js). */

export function art(cid, couleur) {
  const f = "#15131a", t = "#efe9f5";
  const formes = {
    nes: `<rect x="86" y="72" width="148" height="68" rx="8" fill="${f}"/>
            <rect x="100" y="98" width="34" height="11" rx="3" fill="${t}"/>
            <rect x="111" y="87" width="12" height="33" rx="3" fill="${t}"/>
            <rect x="150" y="96" width="38" height="16" rx="8" fill="#2a2731"/>
            <circle cx="203" cy="104" r="10" fill="${couleur}"/>
            <circle cx="177" cy="104" r="10" fill="${couleur}"/>`,
    snes: `<rect x="70" y="76" width="180" height="62" rx="31" fill="${f}"/>
             <rect x="84" y="62" width="40" height="16" rx="8" fill="#2a2731"/>
             <rect x="196" y="62" width="40" height="16" rx="8" fill="#2a2731"/>
             <rect x="98" y="101" width="32" height="10" rx="3" fill="${t}"/>
             <rect x="109" y="90" width="10" height="32" rx="3" fill="${t}"/>
             <circle cx="207" cy="106" r="9" fill="${couleur}"/>
             <circle cx="187" cy="96" r="9" fill="${t}"/>
             <circle cx="187" cy="116" r="9" fill="${t}"/>
             <circle cx="167" cy="106" r="9" fill="${couleur}"/>`,
    gb: `<rect x="124" y="28" width="72" height="144" rx="12" fill="${f}"/>
           <rect x="136" y="42" width="48" height="42" rx="5" fill="${couleur}" opacity=".85"/>
           <rect x="140" y="106" width="22" height="7" rx="2" fill="${t}"/>
           <rect x="147" y="99" width="8" height="21" rx="2" fill="${t}"/>
           <circle cx="176" cy="104" r="7" fill="${couleur}"/>
           <circle cx="176" cy="120" r="7" fill="${couleur}"/>
           <rect x="146" y="146" width="28" height="6" rx="3" fill="#2a2731"/>`,
    megadrive: `<rect x="76" y="80" width="168" height="56" rx="27" fill="${f}"/>
                  <rect x="100" y="103" width="32" height="10" rx="3" fill="${t}"/>
                  <rect x="111" y="92" width="10" height="32" rx="3" fill="${t}"/>
                  <circle cx="172" cy="110" r="10" fill="${couleur}"/>
                  <circle cx="196" cy="108" r="10" fill="${couleur}"/>
                  <circle cx="220" cy="106" r="10" fill="${couleur}"/>`,
    n64: `<path d="M160 60h-16l-20 48-30 10v26h40l14-30h24l14 30h40v-26l-30-10-20-48z" fill="${f}"/>
            <circle cx="160" cy="112" r="15" fill="${t}"/>
            <circle cx="160" cy="112" r="7" fill="${couleur}"/>
            <rect x="96" y="78" width="26" height="9" rx="3" fill="${t}"/>
            <circle cx="213" cy="86" r="8" fill="${couleur}"/>`,
    neogeo: `<rect x="74" y="104" width="172" height="52" rx="10" fill="${f}"/>
               <rect x="108" y="70" width="8" height="38" rx="4" fill="#2a2731"/>
               <circle cx="112" cy="64" r="16" fill="${couleur}"/>
               <circle cx="168" cy="124" r="10" fill="${t}"/>
               <circle cx="194" cy="118" r="10" fill="${t}"/>
               <circle cx="220" cy="124" r="10" fill="${couleur}"/>
               <circle cx="194" cy="142" r="10" fill="${couleur}"/>`,
  };
  return `<svg class="art" viewBox="0 0 320 200" role="img" aria-hidden="true">
      <defs><linearGradient id="d-${cid}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${couleur}" stop-opacity=".82"/>
        <stop offset="1" stop-color="#121014"/></linearGradient></defs>
      <rect width="320" height="200" fill="url(#d-${cid})"/>
      ${formes[cid] || ""}</svg>`;
}

export const SVG_DISQUETTE = `<svg viewBox="0 0 24 24"><path d="M17 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7l-4-4zm-5 16a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm3-10H6V5h9v4z"/></svg>`;

export const SVG_POUBELLE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>`;
