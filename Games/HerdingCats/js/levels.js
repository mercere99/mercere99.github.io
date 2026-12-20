// Speed is cells per second. Patience is in seconds. Laser radius defaults to one cell.
// The four coat colors replace the pale pink, dark pink, tan and cream in the source art.
const cats = {
  mochi: {
    name: "Mochi", trait: "Curious", speed: 4.3, patience: 5, pounce: 0.46,
    bio: "She wiggles, pounces, then wonders where the dot went. She’ll follow it across the whole room, even if you move fast.",
  },
  pepper: {
    name: "Pepper", trait: "Energetic", speed: 5.6, patience: 3.6, pounce: 0.22, reaction: "!",
    coat: ["#504760", "#342e47", "#61546b", "#dbc9b9"], eyes: "#ffdd57", radius: 2,
    bio: "Pepper loves the dot so much he spots it from twice as far away. His little feet can’t stay still for long. Try leading him home last.",
  },
  marmalade: {
    name: "Marmalade", trait: "Sleepy", speed: 3.1, patience: 8, pounce: 0.72, reaction: "dots",
    coat: ["#ffbf60", "#de7036", "#ef9041", "#fff1c1"], eyes: "#33674e",
    bio: "She ambles along and takes her time getting bored. When she’s asleep, only a bump from a friend will do.",
  },
  pip: {
    name: "Pip", trait: "Shy", speed: 4.7, patience: 6, pounce: 0.36,
    coat: ["#b7c7dc", "#7086ab", "#94abcd", "#ffffff"], eyes: "#355171",
    bio: "This little gray tabby is always on the lookout for a cozy box. Pip takes longer to come back out and startles easily.",
    boxDelay: 2.5, fear: 3, reaction: "heart",
  },
  biscuit: {
    name: "Biscuit", trait: "Snuggly", speed: 3.6, patience: 9, pounce: 0.54, reaction: "heart",
    coat: ["#ffe7aa", "#cf9361", "#f7bc77", "#fffbe2"], eyes: "#4f604c",
    bio: "Biscuit kneads the floor with both paws before settling in. This patient little baker is a good first pick for a busy rug.",
  },
  socks: {
    name: "Socks", trait: "Picky", speed: 4.9, patience: 5.5, pounce: 0.34, reaction: "dots",
    coat: ["#927d7b", "#564456", "#fffbec", "#fffbec"], eyes: "#324680", boxDelay: 3,
    bio: "Socks keeps those white paws spotless. Once he finds a box he likes, it takes three seconds of laser coaxing to get him out again.",
  },
  maple: {
    name: "Maple", trait: "Bouncy", speed: 5.9, patience: 4, pounce: 0.27, reaction: "!",
    coat: ["#ffede2", "#cf5c34", "#71404b", "#f99948"], eyes: "#247068",
    bio: "A calico with a spring in her step. She’ll race ahead of the others, but she’s soon off looking for her next adventure.",
  },
};

// A room is 13 squares across by 6 down. [0, 0] is the upper left.
// Rectangles use [x, y, width, height]. Patrols use [left, right, row].
// A platform adds its height at the end of its rectangle.
const rooms = [
  {
    name: "Follow the Dot", rug: [10, 2, 2, 2],
    cats: [["mochi", 2, 3]],
    hint: "Hold the mouse button or Shift near Mochi, then move the dot to the paw rug.",
  },
  {
    name: "Double Trouble", rug: [10, 2, 2, 2],
    cats: [["mochi", 1, 1], ["pepper", 2, 5]],
    hint: "Get both cats home at once. Pepper spots the dot from two cells away. Try gathering them with one sweep!",
  },
  {
    name: "If I Fits, I Sits", rug: [10, 2, 2, 2],
    cats: [["mochi", 1, 2], ["pepper", 2, 5]], boxes: [[5, 2]],
    hint: "Push the box onto the rug. Let go beside it and wait for a cat to curl up inside.",
  },
  {
    name: "Around the Bend", rug: [10, 1, 2, 2],
    cats: [["mochi", 2, 1]], walls: [[6, 0, 1, 4]],
    hint: "Walls hide the dot. Lead Mochi around the end of the wall, keeping the laser in sight.",
  },
  {
    name: "Special Delivery", rug: [10, 3, 2, 2],
    cats: [["mochi", 1, 4], ["pepper", 1, 0]], boxes: [[4, 4]],
    walls: [[6, 0, 1, 3], [6, 5, 1, 1]],
    hint: "Line up the box with the gap. Push it through and give your first cat time to settle.",
  },
  {
    name: "Three’s Company", rug: [9, 2, 3, 2],
    cats: [["mochi", 1, 2], ["pepper", 3, 5], ["marmalade", 1, 0]], boxes: [[4, 2], [7, 3]],
    hint: "Meet Marmalade. She moves slowly but stays put longer. Click any cat to learn its personality.",
  },
  {
    name: "Cat and Mouse", rug: [10, 2, 2, 2],
    cats: [["mochi", 1, 3]], mouse: [4, 9, 2],
    hint: "A passing mouse can steal a cat’s attention. Bring the dot close again once the chase ends.",
  },
  {
    name: "The Mousetrap", rug: [10, 0, 2, 2],
    cats: [["mochi", 1, 1], ["marmalade", 1, 4], ["pepper", 2, 5]], mouse: [4, 10, 4],
    walls: [[6, 0, 1, 3]], boxes: [[9, 2]],
    hint: "Slip past the mouse, then push the box up onto the rug. A cat in a box ignores mice.",
  },
  {
    name: "Let Sleeping Dogs Lie", rug: [10, 2, 2, 2],
    cats: [["mochi", 1, 2]], dog: [6, 1],
    hint: "Stay outside the dog’s red boundary. A bark sends cats scrambling back the way they came.",
  },
  {
    name: "Bark and Squeak", rug: [10, 4, 2, 2],
    cats: [["mochi", 2, 4], ["pepper", 2, 0]], dog: [7, 4], mouse: [2, 6, 0],
    walls: [[9, 2, 1, 3]], boxes: [[10, 3]],
    hint: "Take the high road past the dog, then turn down toward the rug.",
  },
  {
    name: "Wake-Up Call", rug: [10, 2, 2, 2],
    cats: [["mochi", 1, 2], ["marmalade", 6, 2, "sleep"]],
    hint: "Sleeping cats ignore the dot. Run Mochi into Marmalade to wake her, then lead them both home.",
  },
  {
    name: "Room Service", rug: [10, 2, 2, 2],
    cats: [["mochi", 1, 3], ["marmalade", 3, 0, "sleep"], ["pip", 4, 5]],
    buttons: [[5, 4]], doors: [[7, 2], [7, 3]], walls: [[7, 0, 1, 2], [7, 4, 1, 2]],
    hint: "Step on the blue button to open the matching door. It stays open even after you leave.",
  },
  {
    name: "The Cat Flap", rug: [10, 1, 2, 2],
    cats: [["mochi", 1, 1], ["pepper", 5, 5]], boxes: [[3, 1]],
    walls: [[7, 0, 1, 1], [7, 2, 1, 2], [7, 5, 1, 1]], flaps: [[7, 1, 1], [7, 4, -1]],
    hint: "Cat flaps only open in the direction of the arrow. Even a box can slide through.",
  },
  {
    name: "Free Ride", rug: [9, 2, 3, 2],
    cats: [["mochi", 1, 1], ["pepper", 1, 5]], roomba: [2, 11, 2],
    hint: "Step onto the Roomba and release the laser for a ride. Bring the dot close to hop off.",
  },
  {
    name: "Snooze Cruise", rug: [10, 1, 2, 2],
    cats: [["mochi", 2, 4], ["marmalade", 5, 1, "sleep"], ["pepper", 1, 1]], roomba: [1, 11, 2],
    buttons: [[6, 5]], doors: [[8, 2]], walls: [[8, 0, 1, 2], [8, 3, 1, 3]],
    hint: "Open the door so the Roomba can get through. It can carry a passenger right onto the rug.",
  },
  {
    name: "A Step Up", rug: [10, 2, 2, 2],
    cats: [["mochi", 1, 3]], platforms: [[5, 0, 8, 6, 2], [4, 1, 1, 2, 1]],
    hint: "Cats can jump up one step or drop any distance. Use the low platform to reach the top.",
  },
  {
    name: "A Moving Staircase", rug: [10, 1, 2, 2],
    cats: [["mochi", 1, 3], ["marmalade", 3, 0], ["pip", 2, 5]], platforms: [[8, 0, 5, 6, 2]],
    stools: [[4, 3]],
    hint: "Push the wooden step against the ledge. When it can’t move farther, your cat jumps on top.",
  },
  {
    name: "Look Before You Leap", rug: [10, 2, 2, 2],
    cats: [["mochi", 1, 2]], platforms: [[0, 0, 4, 6, 2], [9, 0, 4, 6, 2]],
    stools: [[3, 4]],
    hint: "Push the step into the pit BEFORE you jump down. You’ll need it on the far side to climb out.",
  },
  {
    name: "A Patch of Sunshine", rug: [10, 3, 2, 2],
    cats: [["mochi", 5, 0], ["pip", 1, 3], ["biscuit", 1, 5]], sun: [[6, 3], [10, 4]], boxes: [[7, 4]],
    hint: "Cats bask in sunbeams when the dot goes away. A warm spot can keep a cat in place much longer.",
  },
  {
    name: "On a Roll", rug: [10, 2, 3, 2],
    cats: [["mochi", 0, 2], ["pepper", 2, 5], ["marmalade", 2, 0], ["pip", 5, 4]], yarn: [[3, 2]],
    walls: [[7, 0, 1, 2], [7, 3, 1, 3]], buttons: [[6, 2]], doors: [[7, 2]],
    hint: "A ball of yarn rolls up to three squares when bumped. Roll it onto the button to open the door.",
  },
  {
    name: "Snack Break", rug: [10, 1, 3, 2],
    cats: [["mochi", 4, 0], ["pepper", 1, 4], ["marmalade", 1, 1], ["biscuit", 9, 5]], food: [[5, 3], [10, 2]],
    walls: [[7, 2, 1, 4]],
    hint: "A nearby bowl lures a hungry cat for a short snack. Each bowl has just one serving.",
  },
  {
    name: "Cool as a Cucumber", rug: [10, 3, 3, 2],
    cats: [["mochi", 0, 5], ["pip", 1, 3], ["socks", 0, 0], ["pepper", 6, 0], ["biscuit", 11, 0]],
    cucumbers: [[5, 3], [8, 1]], boxes: [[8, 4], [11, 2]],
    hint: "Surprise! A cucumber scares a cat back once, then rolls away. Approach from the side or go around.",
  },
  {
    name: "The Night Shift", rug: [10, 2, 3, 2],
    cats: [["mochi", 1, 0], ["marmalade", 2, 4, "sleep"], ["pip", 3, 1],
      ["biscuit", 10, 0], ["socks", 9, 5], ["pepper", 0, 5]],
    buttons: [[5, 0], [4, 5]], doors: [[7, 2], [7, 3]], boxes: [[8, 2], [8, 3]],
    walls: [[7, 0, 1, 2], [7, 4, 1, 2]], mouse: [0, 5, 2],
    hint: "Wake Marmalade and light both buttons. Take turns pushing boxes to the rug.",
  },
  {
    name: "Full House", rug: [10, 1, 3, 3],
    cats: [["mochi", 0, 3], ["pepper", 1, 0], ["marmalade", 2, 3, "sleep"], ["pip", 0, 5],
      ["biscuit", 8, 0], ["socks", 11, 5], ["maple", 5, 5]],
    platforms: [[8, 0, 5, 6, 2]], stools: [[4, 3]], dog: [5, 0],
    boxes: [[9, 2], [9, 3]], sun: [[11, 1]],
    hint: "Seven cats, one rug. Build a step below the dog. Settle a few cats in boxes before gathering the rest.",
  },
];
