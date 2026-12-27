/* Noms des touches et des boutons tels qu'EmulatorJS les attend, contrôles d'origine.
 * Module de la page (static/js/consoles/touches.js). */

// Table des touches d'EmulatorJS (data/src/emulator.js) : les noms doivent
// correspondre exactement, sinon la touche est ignorée par l'émulateur.
export const TOUCHES = {
  8: "backspace", 9: "tab", 13: "enter", 16: "shift", 17: "ctrl", 18: "alt",
  19: "pause/break", 20: "caps lock", 27: "escape", 32: "space", 33: "page up",
  34: "page down", 35: "end", 36: "home", 37: "left arrow", 38: "up arrow",
  39: "right arrow", 40: "down arrow", 45: "insert", 46: "delete",
  106: "multiply", 107: "add", 109: "subtract", 110: "decimal point", 111: "divide",
  144: "num lock", 145: "scroll lock", 186: "semi-colon", 187: "equal sign",
  188: "comma", 189: "dash", 190: "period", 191: "forward slash",
  192: "grave accent", 219: "open bracket", 220: "backslash",
  221: "close bracket", 222: "single quote",
};

for (let i = 48; i <= 57; i++) TOUCHES[i] = String(i - 48);

for (let i = 65; i <= 90; i++) TOUCHES[i] = String.fromCharCode(i + 32);

for (let i = 96; i <= 105; i++) TOUCHES[i] = "numpad " + (i - 96);

for (let i = 112; i <= 123; i++) TOUCHES[i] = "f" + (i - 111);

// Libellés de boutons de manette d'EmulatorJS (data/src/gamepad.js).
export const BOUTONS_PAD = ["BUTTON_1", "BUTTON_2", "BUTTON_3", "BUTTON_4",
  "LEFT_TOP_SHOULDER", "RIGHT_TOP_SHOULDER", "LEFT_BOTTOM_SHOULDER",
  "RIGHT_BOTTOM_SHOULDER", "SELECT", "START", "LEFT_STICK", "RIGHT_STICK",
  "DPAD_UP", "DPAD_DOWN", "DPAD_LEFT", "DPAD_RIGHT"];

export const AXES_PAD = ["LEFT_STICK_X", "LEFT_STICK_Y", "RIGHT_STICK_X", "RIGHT_STICK_Y"];

// Ordre des entrées de contrôle d'EmulatorJS, et valeurs par défaut.
const MANETTE = ["BUTTON_2", "BUTTON_4", "SELECT", "START", "DPAD_UP", "DPAD_DOWN",
  "DPAD_LEFT", "DPAD_RIGHT", "BUTTON_1", "BUTTON_3", "LEFT_TOP_SHOULDER",
  "RIGHT_TOP_SHOULDER", "LEFT_BOTTOM_SHOULDER", "RIGHT_BOTTOM_SHOULDER",
  "LEFT_STICK", "RIGHT_STICK", "LEFT_STICK_X:+1", "LEFT_STICK_X:-1",
  "LEFT_STICK_Y:+1", "LEFT_STICK_Y:-1", "RIGHT_STICK_X:+1", "RIGHT_STICK_X:-1",
  "RIGHT_STICK_Y:+1", "RIGHT_STICK_Y:-1"];

const CLAVIER = ["x", "s", "v", "enter", "up arrow", "down arrow", "left arrow",
  "right arrow", "z", "a", "q", "e", "tab", "r", "", "", "h", "f", "g", "t",
  "l", "j", "k", "i"];

export function controlesParDefaut() {
  const jeu = {};
  for (let joueur = 0; joueur < 4; joueur++) {
    jeu[joueur] = {};
    for (let i = 0; i < MANETTE.length; i++) {
      jeu[joueur][i] = { value: joueur === 0 ? CLAVIER[i] : "", value2: MANETTE[i] };
    }
    for (let i = 24; i < 30; i++) jeu[joueur][i] = { value: "" };
  }
  return jeu;
}

export const nomTouche = (code) => TOUCHES[code];
