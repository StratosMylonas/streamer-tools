// Stream Starting Soon - settings. Save as UTF-8, then refresh the browser source in OBS.
window.STARTING_CONFIG = {
  title: "STARTING SOON",

  // Timing (seconds)
  showSeconds: 10, // how long the message stays (including its glitch-in)
  hiddenSeconds: 3, // pause with nothing on screen before it comes back
  glitchEvery: [2, 4.5], // random pause between glitches while shown (min, max); [0, 0] = no glitches

  // Look
  font: "Fredoka", // Google Font name
  fontWeight: 700,
  titleSize: 150, // px
  letterSpacing: 0.03, // em
  color: "#ECEAE6", // off-white like the reference
  shadow: true, // soft shadow so it reads on any background

  // Arrows above the title
  arrows: 9, // number of chevrons; 0 = no arrows
  arrowSize: 58, // px height
  arrowColor: "#ECEAE6",
  arrowSpeed: 1.4, // seconds for the light to run through the arrows

  // Glitch colors (color split left/right)
  glitchColors: ["#FF2A6D", "#05D9E8"],
};
