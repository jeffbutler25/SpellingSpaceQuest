// Vocabulary database for Spelling Space Quest (Grades 1 to 8)
const DEFAULT_WORDS = [
  // Animals
  { word: 'cat', category: 'animals', grade: 1, hint: 'A small furry animal that meows.' },
  { word: 'dog', category: 'animals', grade: 1, hint: 'A friendly pet that barks.' },
  { word: 'pig', category: 'animals', grade: 1, hint: 'A pink farm animal that oinks.' },
  { word: 'cow', category: 'animals', grade: 1, hint: 'A large farm animal that gives milk.' },
  
  { word: 'lion', category: 'animals', grade: 2, hint: 'A big wild cat known as the king of the jungle.' },
  { word: 'bear', category: 'animals', grade: 2, hint: 'A large heavy animal with thick fur.' },
  { word: 'frog', category: 'animals', grade: 2, hint: 'A small green animal that hops and croaks.' },
  
  { word: 'zebra', category: 'animals', grade: 3, hint: 'A wild horse with black and white stripes.' },
  { word: 'turtle', category: 'animals', grade: 3, hint: 'A slow animal with a hard shell on its back.' },
  
  { word: 'rabbit', category: 'animals', grade: 4, hint: 'A fluffy animal with long ears that hops.' },
  { word: 'monkey', category: 'animals', grade: 4, hint: 'A clever animal that climbs trees and loves bananas.' },
  { word: 'tiger', category: 'animals', grade: 4, hint: 'A large wild cat with orange and black stripes.' },
  { word: 'donkey', category: 'animals', grade: 4, hint: 'An animal that looks like a small horse with long ears.' },
  
  { word: 'dolphin', category: 'animals', grade: 5, hint: 'A friendly and smart sea animal that breathes through a blowhole.' },
  { word: 'octopus', category: 'animals', grade: 5, hint: 'A sea creature with eight arms.' },
  
  { word: 'elephant', category: 'animals', grade: 6, hint: 'A huge grey animal with a trunk and large ears.' },
  { word: 'kangaroo', category: 'animals', grade: 6, hint: 'An Australian animal that carries its baby in a pouch.' },
  
  { word: 'alligator', category: 'animals', grade: 7, hint: 'A large reptile with sharp teeth and a long tail.' },
  
  { word: 'dinosaur', category: 'animals', grade: 8, hint: 'An extinct giant reptile from millions of years ago.' },

  // Colors
  { word: 'red', category: 'colors', grade: 1, hint: 'The color of a ripe strawberry or a stop sign.' },
  { word: 'grey', category: 'colors', grade: 1, hint: 'The color of rain clouds or a mouse.' },
  
  { word: 'blue', category: 'colors', grade: 2, hint: 'The color of the sky on a sunny day.' },
  { word: 'pink', category: 'colors', grade: 2, hint: 'A light color often associated with cotton candy.' },
  
  { word: 'green', category: 'colors', grade: 3, hint: 'The color of grass and tree leaves.' },
  { word: 'yellow', category: 'colors', grade: 3, hint: 'The color of the sun and ripe bananas.' },
  
  { word: 'orange', category: 'colors', grade: 4, hint: 'A bright color named after a sweet citrus fruit.' },
  { word: 'purple', category: 'colors', grade: 4, hint: 'A royal color made by mixing red and blue.' },
  { word: 'silver', category: 'colors', grade: 4, hint: 'A shiny color, like a coin.' },
  
  { word: 'magenta', category: 'colors', grade: 5, hint: 'A bright, purplish-red color.' },
  
  { word: 'charcoal', category: 'colors', grade: 6, hint: 'A very dark grey, almost black, color.' },
  
  { word: 'turquoise', category: 'colors', grade: 7, hint: 'A greenish-blue color, like tropical ocean water.' },
  
  { word: 'rainbow', category: 'colors', grade: 8, hint: 'A band of colors in the sky after it rains.' },

  // Fruits
  { word: 'plum', category: 'fruits', grade: 1, hint: 'A sweet round fruit with dark purple skin.' },
  { word: 'lime', category: 'fruits', grade: 1, hint: 'A sour green citrus fruit.' },
  
  { word: 'pear', category: 'fruits', grade: 2, hint: 'A sweet green fruit shaped like a teardrop.' },
  { word: 'kiwi', category: 'fruits', grade: 2, hint: 'A small brown fuzzy fruit with green inside.' },
  
  { word: 'apple', category: 'fruits', grade: 3, hint: 'A crunchy fruit that can be red, green, or yellow.' },
  { word: 'peach', category: 'fruits', grade: 3, hint: 'A sweet fuzzy fruit with a large pit.' },
  
  { word: 'banana', category: 'fruits', grade: 4, hint: 'A long yellow fruit that you peel and eat.' },
  { word: 'orange', category: 'fruits', grade: 4, hint: 'A round citrus fruit rich in Vitamin C.' },
  { word: 'grapes', category: 'fruits', grade: 4, hint: 'Small round purple or green fruits that grow in bunches.' },
  { word: 'cherry', category: 'fruits', grade: 4, hint: 'A small round red fruit with a stone inside.' },
  
  { word: 'apricot', category: 'fruits', grade: 5, hint: 'A small peach-like fruit of an orange-yellow color.' },
  { word: 'blueberry', category: 'fruits', grade: 5, hint: 'A small round blue fruit that is sweet.' },
  
  { word: 'strawberry', category: 'fruits', grade: 6, hint: 'A small red berry with seeds on the outside.' },
  
  { word: 'watermelon', category: 'fruits', grade: 7, hint: 'A very large fruit with green skin and red sweet flesh.' },
  
  { word: 'pineapple', category: 'fruits', grade: 8, hint: 'A prickly tropical fruit with sweet yellow flesh inside.' },
  { word: 'pomegranate', category: 'fruits', grade: 8, hint: 'A round red fruit containing many juicy seeds.' },

  // School
  { word: 'book', category: 'school', grade: 1, hint: 'You read pages inside this.' },
  { word: 'desk', category: 'school', grade: 1, hint: 'A table you sit at to do your school work.' },
  { word: 'glue', category: 'school', grade: 1, hint: 'Sticky liquid used to hold papers together.' },
  { word: 'pen', category: 'school', grade: 1, hint: 'A tool used for writing with ink.' },
  
  { word: 'paper', category: 'school', grade: 2, hint: 'Thin sheets you write or draw on.' },
  
  { word: 'ruler', category: 'school', grade: 3, hint: 'A straight tool used to measure lines.' },
  
  { word: 'pencil', category: 'school', grade: 4, hint: 'A wooden writing tool that you can erase.' },
  { word: 'eraser', category: 'school', grade: 4, hint: 'Used to rub out pencil mistakes.' },
  { word: 'school', category: 'school', grade: 4, hint: 'A place where children go to learn.' },
  
  { word: 'teacher', category: 'school', grade: 5, hint: 'A person who helps you learn new things.' },
  { word: 'notebook', category: 'school', grade: 5, hint: 'A book with blank pages for writing notes.' },
  
  { word: 'backpack', category: 'school', grade: 6, hint: 'A bag you wear on your back to carry books.' },
  
  { word: 'classroom', category: 'school', grade: 7, hint: 'A room in a school where lessons take place.' },
  
  { word: 'scissors', category: 'school', grade: 8, hint: 'A tool with two blades used for cutting paper.' },
  { word: 'alphabet', category: 'school', grade: 8, hint: 'The set of letters from A to Z.' },

  // Space
  { word: 'sun', category: 'space', grade: 1, hint: 'The hot star at the center of our solar system.' },
  { word: 'mars', category: 'space', grade: 1, hint: 'The red planet next to Earth.' },
  
  { word: 'moon', category: 'space', grade: 2, hint: 'The bright object that orbits Earth at night.' },
  { word: 'star', category: 'space', grade: 2, hint: 'A tiny twinkling light in the night sky.' },
  
  { word: 'orbit', category: 'space', grade: 3, hint: 'The path a planet or moon takes around another object.' },
  
  { word: 'rocket', category: 'space', grade: 4, hint: 'A vehicle used to travel into outer space.' },
  { word: 'planet', category: 'space', grade: 4, hint: 'A large round object in space that orbits a star.' },
  { word: 'comet', category: 'space', grade: 4, hint: 'A ball of ice and dust with a long glowing tail.' },
  { word: 'meteor', category: 'space', grade: 4, hint: 'A shooting star burning up in Earth\'s atmosphere.' },
  
  { word: 'galaxy', category: 'space', grade: 5, hint: 'A huge system of billions of stars, gas, and dust.' },
  
  { word: 'telescope', category: 'space', grade: 6, hint: 'An instrument used to look at distant stars and planets.' },
  
  { word: 'spaceship', category: 'space', grade: 7, hint: 'A spacecraft designed to travel in outer space.' },
  
  { word: 'astronaut', category: 'space', grade: 8, hint: 'A person who is trained to travel into space.' },
  { word: 'universe', category: 'space', grade: 8, hint: 'All of space and everything in it.' }
];

// Globally available variable DEFAULT_WORDS for browser compatibility
