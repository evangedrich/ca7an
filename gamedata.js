// game info - to be initialized in index.html by game host

function setUpBoard(playerNum) {

let extension = false;
if (playerNum>=2 && playerNum<=4) {
  extension = false;
} else if (playerNum>=5 && playerNum<=6) {
  extension = true;
}

// generate board data
class Point {
  constructor(x_, y_) {
    this.x = x_;
    this.y = y_;
  }
}
class Hex { // Cube storage, cube constructor
  constructor(q_, r_, s_) {
    this.q = q_;
    this.r = r_;
    this.s = s_;
  }
  get points() {
    return this.gatherPoints();
  }
  calcPoint(i) {
    const a = 10;
    let angle_deg = 60 * i;
    let angle_rad = Math.PI / 180 * angle_deg;
    return new Point(this.q + a * Math.cos(angle_rad), this.r + a * Math.sin(angle_rad));
  }
  gatherPoints() {
    const points = [];
    for (let i=0; i<6; i++) {
      points.push(this.calcPoint(i));
    }
    return points;
  }
}
class Layout { // convert axial coordinates to pixel values
  constructor(q,r) {
    if (true) {
      this.x = 10*(3/2*q);
      this.y = 10*(Math.sqrt(3)/2*q + Math.sqrt(3)*r);
    }
  }
}

let max,lim;
if (extension) {max = 3;} else {max = 2;}
const hexArray = []; // to be used for setting up Board layout
const faces = []; // to insert into firestore for tile faces
let hexQ = []; let hexR = [];
for (let i=-max; i<=max; i++) { hexQ.push(i); }
for (let i=max; i>=-max; i--) { hexR.push(i); }
for (let i=0; i<=(max+max); i++) {
  for (let j=0; j<=(max+max); j++) {
    if (extension) {lim = (!((hexR[j]==-max)||(-hexQ[i]-hexR[j]>=max)||(-hexQ[i]-hexR[j]<-max)));}
    else {lim = (!((hexR[j]==-max-1)||(-hexQ[i]-hexR[j]>max)||(-hexQ[i]-hexR[j]<-max)));}
    if (lim) {
      // push appropriate hexes to hex array
      let hexLayout = new Layout(hexQ[i],hexR[j],0);
      hexArray.push(new Hex(hexLayout.x,hexLayout.y,0));
      // push hex centerpoint grid and screen vals to face array
      faces.push({
        grid: {x:hexQ[i],y:hexR[j]},
        screen: {q:hexLayout.x,r:hexLayout.y},
      });
    }
  }
}

const vertices = [];
hexArray.forEach((hex, i) => {
  let hexGridCenter = faces[i].grid;
  vertices.push({
    grid: {x: hexGridCenter.x, y: hexGridCenter.y, z: "R"},
    screen: {u: hex.points[0].x, v: hex.points[0].y},
    settlement: {settler: "", type: "", port: ""}
  });
  vertices.push({
    grid: {x: hexGridCenter.x+1, y: hexGridCenter.y, z: "L"},
    screen: {u: hex.points[1].x, v: hex.points[1].y},
    settlement: {settler: "", type: "", port: ""}
  });
  vertices.push({
    grid: {x: hexGridCenter.x-1, y: hexGridCenter.y+1, z: "R"},
    screen: {u: hex.points[2].x, v: hex.points[2].y},
    settlement: {settler: "", type: "", port: ""}
  });
  vertices.push({
    grid: {x: hexGridCenter.x, y: hexGridCenter.y, z: "L"},
    screen: {u: hex.points[3].x, v: hex.points[3].y},
    settlement: {settler: "", type: "", port: ""}
  });
  vertices.push({
    grid: {x: hexGridCenter.x-1, y: hexGridCenter.y, z: "R"},
    screen: {u: hex.points[4].x, v: hex.points[4].y},
    settlement: {settler: "", type: "", port: ""}
  });
  vertices.push({
    grid: {x: hexGridCenter.x+1, y: hexGridCenter.y-1, z: "L"},
    screen: {u: hex.points[5].x, v: hex.points[5].y},
    settlement: {settler: "", type: "", port: ""}
  });
});
// remove duplicates
vertices.forEach((thisV, i) => {
  vertices.forEach((thatV, j) => {
    if ((thisV.grid.x == thatV.grid.x) && (thisV.grid.y == thatV.grid.y) && (thisV.grid.z == thatV.grid.z) && !(i == j)) {
      vertices.splice(j,1);
    }
  });
});
// add ports
vertices.forEach(v => {
  if (extension) { // extension ports
    if (
      (v.grid.x==-1 && v.grid.y==-2 && v.grid.z=="R") || (v.grid.x==1 && v.grid.y==-3 && v.grid.z=="L") ||
      (v.grid.x==3 && v.grid.y==0 && v.grid.z=="R") || (v.grid.x==4 && v.grid.y==0 && v.grid.z=="L") ||
      (v.grid.x==0 && v.grid.y==3 && v.grid.z=="R") || (v.grid.x==1 && v.grid.y==3 && v.grid.z=="L") ||
      (v.grid.x==-4 && v.grid.y==4 && v.grid.z=="R") || (v.grid.x==-3 && v.grid.y==3 && v.grid.z=="L") ||
      (v.grid.x==-3 && v.grid.y==0 && v.grid.z=="R") || (v.grid.x==-2 && v.grid.y==0 && v.grid.z=="L")
    ) {
      v.settlement.port = "three";
    } else if (
      (v.grid.x==2 && v.grid.y==-2 && v.grid.z=="R") || (v.grid.x==4 && v.grid.y==-3 && v.grid.z=="L") ||
      (v.grid.x==-4 && v.grid.y==2 && v.grid.z=="R") || (v.grid.x==-3 && v.grid.y==2 && v.grid.z=="L")
    ) {
      v.settlement.port = "wool";
    } else if ( (v.grid.x==1 && v.grid.y==-2 && v.grid.z=="R") || (v.grid.x==2 && v.grid.y==-3 && v.grid.z=="L") ) {
      v.settlement.port = "brick";
    } else if ( (v.grid.x==3 && v.grid.y==-1 && v.grid.z=="R") || (v.grid.x==4 && v.grid.y==-2 && v.grid.z=="L") ) {
      v.settlement.port = "lumber";
    } else if ( (v.grid.x==1 && v.grid.y==2 && v.grid.z=="R") || (v.grid.x==3 && v.grid.y==1 && v.grid.z=="L") ) {
      v.settlement.port = "grain";
    } else if ( (v.grid.x==-2 && v.grid.y==4 && v.grid.z=="R") || (v.grid.x==0 && v.grid.y==3 && v.grid.z=="L") ) {
      v.settlement.port = "ore";
    }
  } else { // base game ports
    if (
      (v.grid.x==-1 && v.grid.y==3 && v.grid.z=="R") || (v.grid.x==1 && v.grid.y==2 && v.grid.z=="L") ||
      (v.grid.x==-3 && v.grid.y==2 && v.grid.z=="R") || (v.grid.x==-2 && v.grid.y==1 && v.grid.z=="L") ||
      (v.grid.x==-3 && v.grid.y==0 && v.grid.z=="R") || (v.grid.x==-2 && v.grid.y==0 && v.grid.z=="L") ||
      (v.grid.x==2 && v.grid.y==-2 && v.grid.z=="R") || (v.grid.x==3 && v.grid.y==-3 && v.grid.z=="L")
    ) {
      v.settlement.port = "three";
    } else if (
      (v.grid.x==-2 && v.grid.y==3 && v.grid.z=="R") || (v.grid.x==-1 && v.grid.y==2 && v.grid.z=="L")
    ) {
      v.settlement.port = "wool";
    } else if ( (v.grid.x==-2 && v.grid.y==-1 && v.grid.z=="R") || (v.grid.x==0 && v.grid.y==-2 && v.grid.z=="L") ) {
      v.settlement.port = "brick";
    } else if ( (v.grid.x==0 && v.grid.y==-2 && v.grid.z=="R") || (v.grid.x==2 && v.grid.y==-3 && v.grid.z=="L") ) {
      v.settlement.port = "lumber";
    } else if ( (v.grid.x==2 && v.grid.y==-1 && v.grid.z=="R") || (v.grid.x==3 && v.grid.y==-1 && v.grid.z=="L") ) {
      v.settlement.port = "grain";
    } else if ( (v.grid.x==1 && v.grid.y==1 && v.grid.z=="R") || (v.grid.x==2 && v.grid.y==1 && v.grid.z=="L") ) {
      v.settlement.port = "ore";
    }
  }
});

const edges = [];
hexArray.forEach((hex, i) => {
  let hexGridCenter = faces[i].grid;
  edges.push({
    grid: {x: hexGridCenter.x+1, y: hexGridCenter.y, z: "W"},
    screen: {u1: hex.points[0].x, v1: hex.points[0].y, u2: hex.points[1].x, v2: hex.points[1].y},
    road: ""
  });
  edges.push({
    grid: {x: hexGridCenter.x, y: hexGridCenter.y+1, z: "N"},
    screen: {u1: hex.points[1].x, v1: hex.points[1].y, u2: hex.points[2].x, v2: hex.points[2].y},
    road: ""
  });
  edges.push({
    grid: {x: hexGridCenter.x-1, y: hexGridCenter.y+1, z: "E"},
    screen: {u1: hex.points[2].x, v1: hex.points[2].y, u2: hex.points[3].x, v2: hex.points[3].y},
    road: ""
  });
  edges.push({
    grid: {x: hexGridCenter.x, y: hexGridCenter.y, z: "W"},
    screen: {u1: hex.points[3].x, v1: hex.points[3].y, u2: hex.points[4].x, v2: hex.points[4].y},
    road: ""
  });
  edges.push({
    grid: {x: hexGridCenter.x, y: hexGridCenter.y, z: "N"},
    screen: {u1: hex.points[4].x, v1: hex.points[4].y, u2: hex.points[5].x, v2: hex.points[5].y},
    road: ""
  });
  edges.push({
    grid: {x: hexGridCenter.x, y: hexGridCenter.y, z: "E"},
    screen: {u1: hex.points[5].x, v1: hex.points[5].y, u2: hex.points[0].x, v2: hex.points[0].y},
    road: ""
  });
});
edges.forEach((thisE, i) => {
  edges.forEach((thatE, j) => {
    if ((thisE.grid.x == thatE.grid.x) && (thisE.grid.y == thatE.grid.y) && (thisE.grid.z == thatE.grid.z) && !(i == j)) {
      edges.splice(j,1);
    }
  });
});

return {faces,edges,vertices};
}

function shuffle(arr1, arr2, arr3, arr4) {
  for (var i = arr1.length - 1; i > 0; i--) { // the old Fisher-Yates shuffle
    var j = Math.floor(Math.random() * i);
    var temp1 = arr1[i];
    arr1[i] = arr1[j];
    arr1[j] = temp1;
    var temp2 = arr2[i];
    arr2[i] = arr2[j];
    arr2[j] = temp2;
    var temp3 = arr3[i];
    arr3[i] = arr3[j];
    arr3[j] = temp3;
    var temp4 = arr4[i];
    arr4[i] = arr4[j];
    arr4[j] = temp4;
  }
}

const terrR = [
  "brick",
  "lumber",
  "grain",
  "wool",
  "ore",
  "desert"
];
const terrC = [
  "#A34730", //brick
  "#146857", //lumber
  "#D3B64E", //grain
  "#57C17A", //wool
  "#675896", //ore
  "transparent" //desert
];

function setNumbers(faces) {
  let numberTokens, terrain, probDots, resourceNames;
  if (faces.length==19) { // for BASE GAME
    numberTokens = [" "]; // one desert "token"
    for (let i=2; i<=12; i++) { if (!(i==7)) { numberTokens.push(i); if (!(i==2 || i==12)) { numberTokens.push(i); } } } // 18 tokens
    terrain = [terrC[5]]; // one desert color
    resourceNames = [terrR[5]]; // one desert resType
    for (let i=0; i<4; i++) {
      if (i<3) { terrain.push(terrC[0],terrC[4]); resourceNames.push(terrR[0],terrR[4]); }
      if (i<4) { terrain.push(terrC[1],terrC[2],terrC[3]); resourceNames.push(terrR[1],terrR[2],terrR[3]); }
    }
    probDots = [" "];
    let prob = 1;
    for (let i=2; i<=12; i++) {
      if (i<7) {
        if (!(i==7)) { probDots.push(".".repeat(prob)); if (!(i==2 || i==12)) { probDots.push(".".repeat(prob)); } } prob+=1;
      } if (i>=7) {
        if (!(i==7)) { probDots.push(".".repeat(prob)); if (!(i==2 || i==12)) { probDots.push(".".repeat(prob)); } } prob-=1;
      }
    }
  } else { // for EXTENSION
    numberTokens = [" "," "]; // two deserts
    for (let i=2; i<=12; i++) { if (!(i==7)) { numberTokens.push(i,i); if (!(i==2 || i==12)) { numberTokens.push(i); } } }
    terrain = [terrC[5],terrC[5]];
    resourceNames = [terrR[5],terrR[5]];
    for (let i=0; i<6; i++) {
      if (i<5) { terrain.push(terrC[0],terrC[4]); resourceNames.push(terrR[0],terrR[4]); }
      if (i<6) { terrain.push(terrC[1],terrC[2],terrC[3]); resourceNames.push(terrR[1],terrR[2],terrR[3]); }
    }
    probDots = [" ", " "];
    let prob = 1;
    for (let i=2; i<=12; i++) {
      if (i<7) {
        if (!(i==7)) { probDots.push(".".repeat(prob),".".repeat(prob)); if (!(i==2 || i==12)) { probDots.push(".".repeat(prob)); } } prob+=1;
      } if (i>=7) {
        if (!(i==7)) { probDots.push(".".repeat(prob),".".repeat(prob)); if (!(i==2 || i==12)) { probDots.push(".".repeat(prob)); } } prob-=1;
      }
    }
  }
  shuffle(numberTokens, terrain, probDots, resourceNames);
  faces.forEach((hex, i) => {
    Object.assign(faces[i], { terrain:{resource: resourceNames[i], color: terrain[i]}, token:{number: numberTokens[i], probability: probDots[i]}, blocked: false });
  });

  // once assigned, switch around any 6s/8s next to each other
  function getNeighbors(face, gameFs) { // returns 6 faces surrounding a face (for moving tiles)
    let n1,n2,n3,n4,n5,n6; // ordered like a clock from 6:00 around counter-clockwise
    n1 = gameFs.filter(obj => {
      return ((obj.grid.x == face.grid.x) && (obj.grid.y == face.grid.y+1))
    })[0];
    n2 = gameFs.filter(obj => {
      return ((obj.grid.x == face.grid.x+1) && (obj.grid.y == face.grid.y))
    })[0];
    n3 = gameFs.filter(obj => {
      return ((obj.grid.x == face.grid.x+1) && (obj.grid.y == face.grid.y-1))
    })[0];
    n4 = gameFs.filter(obj => {
      return ((obj.grid.x == face.grid.x) && (obj.grid.y == face.grid.y-1))
    })[0];
    n5 = gameFs.filter(obj => {
      return ((obj.grid.x == face.grid.x-1) && (obj.grid.y == face.grid.y))
    })[0];
    n6 = gameFs.filter(obj => {
      return ((obj.grid.x == face.grid.x-1) && (obj.grid.y == face.grid.y+1))
    })[0];
    let neighbors = [];
    [n1,n2,n3,n4,n5,n6].forEach(obj => { if (obj !== undefined) { neighbors.push(obj); } });
    return neighbors;
  }
  function goodNeighbors(face,faces) { // returns true if no surrounding 6/8s, else false
    let neighbors = getNeighbors(face,faces), isGood = true;
    neighbors.forEach(neighbor => {
      if (neighbor.token.number==6 || neighbor.token.number==8) {isGood=false;}
    }); return isGood;
  }
  function getSpot(faces,type) { // returns either good (non-6/8) or bad (6/8) type spot, or false if no bad spots
    for (let i=0; i<faces.length; i++) {
      let isType;
      if (type=="bad") {isType=(faces[i].token.number==6 || faces[i].token.number==8) && !goodNeighbors(faces[i],faces);}
      else if (type=="good") {isType=(faces[i].token.number!=6 && faces[i].token.number!=8) && goodNeighbors(faces[i],faces);}
      if (isType) {
        return {index: i, token: {number: faces[i].token.number, probability: faces[i].token.probability}};
      }
    } return false;
  }
  while (!!getSpot(faces,"bad")) { // while true that badSpots remain
    let badSpot = getSpot(faces,"bad");
    let moveTo = getSpot(faces,"good");
    faces[badSpot.index].token = moveTo.token;
    faces[moveTo.index].token = badSpot.token;
  }
}

function prepDevCards(playerNum) {
  // other board-level data
  var devCardDeck = [];
  let x=0, xK= 0; if (playerNum>=5) {x=1; xK=6;}
  for (var k=0; k<14+xK; k++) {
    devCardDeck.push("k");
  }
  for (var vp=0; vp<5; vp++) {
    devCardDeck.push("vp");
  }
  for (var r=0; r<2+x; r++) {
    devCardDeck.push("r");
    devCardDeck.push("m");
    devCardDeck.push("y");
  }
  for (var i=devCardDeck.length-1; i>0; i--) { // the old Fisher-Yates deck shuffle
    var j = Math.floor(Math.random() * i);
    var tempo = devCardDeck[i];
    devCardDeck[i] = devCardDeck[j];
    devCardDeck[j] = tempo;
  }
  return devCardDeck;
}


// default player-level data
var defaultPlayer = {
  username: "default",
  color: "gray",
  vp: 0,
  cards: { brick:0, lumber:0, grain:0, wool:0, ore:0 },
  devCards: { k:0, r:0, y:0, m:0 },
  road: 0,
  army: 0,
  devRoad: false,
  devVP: 0,
  longestRoad: false,
  largestArmy: false,
  myTurn: false,
  canRoll: false,
  canBuild: false,
  settlements: [],
  hasPort: { three:false, brick:false, lumber:false, grain:false, wool:false, ore:false },
  trade: { isActive: false, partners: [], give: {brick:0,lumber:0,grain:0,wool:0,ore:0}, take: {brick:0,lumber:0,grain:0,wool:0,ore:0} },
  audio: true
};
let playerColors = ["#FF7F3A","#1883BC","#E63946","#942263","#D5E354","darkcyan"];


// this function will be run on "CREATE GAME" button click using above
const prepGameData = (players,hostUID) => {
  // establish game reference
  let newGameRef = db.collection("games").doc();
  // set user-level data
  let playerIDs=[], playerDocs=[];
  for (let pID in players) {
    playerIDs.push(pID);
    db.collection("users").doc(pID).get().then(doc => {
      defaultPlayer.username = doc.data().username;
      defaultPlayer.color = playerColors.shift();
      newGameRef.collection("players").doc(pID).set(defaultPlayer);
    });
  }
  // set game-level data
  let playerNum = playerIDs.length;
  let isExtension=false; if (playerNum>=5) {isExtension=true;}
  let board = setUpBoard(playerNum);
  setNumbers(board.faces);
  let devCardDeck = prepDevCards(playerNum);
  newGameRef.set({
    board: {
      faces: board.faces,
      vertices: board.vertices,
      edges: board.edges
    },
    players: playerIDs,
    dice: [1,1],
    devCardDeck: devCardDeck,
    gameState: {
      builders: [],
      order: playerIDs,
      phase: "initial",
      ready: false
    },
    turns: 0,
    ready: true,
    mustDiscardHalf: [],
    robberPending: false,
    gameLog: [],
    chat: [],
    extension: isExtension
  });
  // ready all users
  for (let pID in players) {
    db.collection("users").doc(pID).update({inGame:true});
  }
};
