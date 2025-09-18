// THIS FILE CONTAINS JS THAT GENERATES, UPDATES & TRACKS BOARD SVG

function hex2DOM(sixPoints) {
  $("#boardTiles").append(`<polygon class="hexFill2" points="${sixPoints[0].x},${sixPoints[0].y} ${sixPoints[1].x},${sixPoints[1].y} ${sixPoints[2].x},${sixPoints[2].y} ${sixPoints[3].x},${sixPoints[3].y} ${sixPoints[4].x},${sixPoints[4].y} ${sixPoints[5].x},${sixPoints[5].y}" />`);
}

function writeBoardTiles(currentUserID,currentGameRef) {
  currentGameRef.get().then(gameRef => {
    // first, update title to CA7AN+ if extension
    let isExtension = gameRef.data().extension;
    let addendum = "cA7An"; if (isExtension) {addendum="cA7An+"}
    $("#pageTitle").find("span").html(addendum);
    // then, update boardSpace viewBox size
    if (!isExtension) {
      let boardSpace={}, viewBox=$(".boardSpace").attr("viewBox").split(" ");
      boardSpace.x = parseFloat(viewBox[0]); boardSpace.y = parseFloat(viewBox[1]);
      boardSpace.w = parseFloat(viewBox[2]); boardSpace.h = parseFloat(viewBox[3]);
      let niewBox = `${boardSpace.x+8} ${boardSpace.y-1} ${boardSpace.w-16} ${boardSpace.h-15}`;
      $(".boardSpace").attr("viewBox",niewBox);
    }
    // finally, get data to write out board outlines
    let gameEs = gameRef.data().board.edges;
    let gameVs = gameRef.data().board.vertices;
    // draw static board lines
    gameEs.forEach(edge => {
      $("#boardTiles").append(`<line stroke="white" stroke-width="0.25" stroke-linecap="round" x1="${edge.screen.u1}" y1="${edge.screen.v1}" x2="${edge.screen.u2}" y2="${edge.screen.v2}" />`);
      //$("#boardCoords").append(`<text x="${((edge.screen.u1+edge.screen.u2)/2)-2}" y="${((edge.screen.v1+edge.screen.v2)/2)+1}" font-size="2" fill="gold" stroke="none">${edge.grid.x},${edge.grid.y} ${edge.grid.z}</text>`);
      // ***SHOW EDGE COORD*** $("#boardTiles").append(`<text x="${((edge.screen.u1+edge.screen.u2)/2)-2}" y="${((edge.screen.v1+edge.screen.v2)/2)+1}" font-size="2" fill="blue" stroke="none">${edge.grid.x},${edge.grid.y} ${edge.grid.z}</text>`);
    });
    //draw static port circles
    gameVs.forEach(vertex => {
      let portOptions = [{type:"three",color:"gray"},{type:"brick",color:"#A34730"},{type:"lumber",color:"#146857"},{type:"grain",color:"#D3B64E"},{type:"wool",color:"#57C17A"},{type:"ore",color:"#675896"}];
      portOptions.forEach(p => {
        if (vertex.settlement.port == p.type) {
          $("#boardTiles").append(`<circle r="1.875" fill="none" stroke="${p.color}" stroke-width="0.25" cx="${vertex.screen.u}" cy="${vertex.screen.v}" />`);
        }
      });
    });
    // used to determine if new message on refresh
    let msgTot = gameRef.data().chat.length;
    $("#msgCounter").html(msgTot);
    // store current board pieces in DOM
    $("#board").data(gameRef.data().board);
  });
}
const resizeElements = (currentUserID,currentGameRef) => {
  // best fit monitor displays
  let frameW = parseInt($("body").css("width"))-425;
  $(".boardFrame").css({"width":`${frameW}px`});
  let frameH = parseInt($(".boardFrame").css("height"));
  let containerW = frameH/17*18;
  if (containerW>frameW) {containerW=frameW;};
  $(".boardContainer").css({"width":`${containerW}px`,"left":`${(frameW-containerW)/2}px`});
  // for mobile displays
  //var isMobile = /iPhone|iPod|Android/i.test(navigator.userAgent);
  let isMobile = parseInt($("html").css("width"))<=450;
  if (isMobile) {
    console.log("Resized to fit your mobile device.");
    $(".buttonBar").css({
      'width': '60px',
      'height': '210px'
    });
    $.fn.reverseChildren = function() {
      return this.each(function(){
        var $this = $(this);
        $this.children().each(function(){
          $this.prepend(this);
        });
      });
    };
    $('.buttonBar-left,.buttonBar-right').reverseChildren();
    $(".butt").css({ 'margin-left': '0px', 'margin-bottom': '10px' });
    $(".boardFrame").css({"width": "95vw"});
    $(".boardContainer").css({"left": "0px","width": "95vw"});
    $(".boardZoom").css({"position":"fixed","right":"70px","top":"70px"});
  }
};

function placeTokens(currentUserID,currentGameRef) {
  let currentGameID = currentGameRef.E_.path.segments[1];
  currentGameRef.get().then(doc => {
    let boardFaces = doc.data().board.faces;
    let robberPending=doc.data().robberPending, roller=doc.data().gameState.order[0], robClk="";
    if (robberPending && roller==currentUserID) {robClk="potentialRobber-clickable";}
    boardFaces.forEach((face, i) => {
      let q = face.screen.q - 2.5; let r = face.screen.r + 1.5; // to center all one-digit numbers
      if (face.token.number>9) { q -= 2.5; } // to center all two-digit numbers
      let q2 = face.screen.q - (face.token.probability.length/1.25); let r2 = face.screen.r + 4; // to center all probability dots
      $("#boardTiles").append(`
        <text x="${q}" y="${r}" font-size="8" fill="${face.terrain.color}" stroke="none" class="tokenNumber">${face.token.number}</text>
        <text x="${q2}" y="${r2}" font-size="8" fill="${face.terrain.color}" stroke="none" class="tokenDots">${face.token.probability}</text>
        <circle class="potentialRobber ${robClk}" r="7" stroke="transparent" fill="transparent" stroke-width="0.25" cx="${face.screen.q}" cy="${face.screen.r}" onclick='placeRobber(this,"${currentGameID}","${currentUserID}")' />
      `);
      //add below to above to see face coords
      //<text x="${face.screen.q - 2.5}" y="${r-7.5}" font-size="3" fill="${face.terrain.color}" stroke="none">${face.grid.x},${face.grid.y}</text>
      //<text x="${face.screen.q - 2.5}" y="${face.screen.r + 1.5}" font-size="8" fill="white" stroke="none">X</text>
      //<path d="M${face.screen.q-6.3},${face.screen.r-6.3} ${face.screen.q+6.3},${face.screen.r+6.3} M${face.screen.q+6.3},${face.screen.r-6.3} ${face.screen.q-6.3},${face.screen.r+6.3}" stroke="transparent" stroke-width="0.25" />
    });
    $(".boardContainer").html($(".boardContainer").html());
  });
}

function zoomBoard() {
  const rate = 0.2;
  let currZoom = 1;
  let resetLeft = ((parseInt($("body").css("width"))-425)-(parseInt($(".boardFrame").css("height"))/17*18))/2;
  if (parseInt($("html").css("width"))<=450) {resetLeft=0;}
  if (parseInt($(".boardFrame").css("width"))==parseInt($(".boardContainer").css("width"))) {resetLeft=0;}
  $(".boardZoom-in").click(function() {
    currZoom += rate;
    $(".boardContainer").css("transform",`translateY(-50%) scale(${currZoom},${currZoom})`);
  });
  $(".boardZoom-out").click(function() {
    currZoom -= rate;
    $(".boardContainer").css("transform",`translateY(-50%) scale(${currZoom},${currZoom})`);
  });
  $(".boardZoom-none").click(function() {
    currZoom = 1;
    $(".boardContainer").css({
      'transform': `translateY(-50%) scale(${currZoom},${currZoom})`,
      'top': '50%', 'left': `${resetLeft}px`, 'transition': 'transform 100ms, top 100ms, left 100ms'
    });
  });
}


function dragElement(elmnt) {
  var pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;
  if (document.getElementById(elmnt.id + "header")) { // if present, the header is where you move the DIV from:
    document.getElementById(elmnt.id + "header").onmousedown = dragMouseDown;
  } else { // otherwise, move the DIV from anywhere inside the DIV:
    elmnt.onmousedown = dragMouseDown;
  }
  function dragMouseDown(e) {
    elmnt.style.transition = "transform 100ms";
    elmnt.style.cursor = "move";//"all-scroll";
    e = e || window.event;
    e.preventDefault();
    pos3 = e.clientX; // get the mouse cursor position at startups
    pos4 = e.clientY;
    document.onmouseup = closeDragElement;
    document.onmousemove = elementDrag; // call a function whenever the cursor moves
  }
  function elementDrag(e) {
    e = e || window.event;
    e.preventDefault();
    pos1 = pos3 - e.clientX; // calculate the new cursor position:
    pos2 = pos4 - e.clientY;
    pos3 = e.clientX;
    pos4 = e.clientY;
    elmnt.style.top = (elmnt.offsetTop - pos2) + "px"; // set the element's new position:
    elmnt.style.left = (elmnt.offsetLeft - pos1) + "px";
  }
  function closeDragElement() { // stop moving when mouse button is released:
    elmnt.style.cursor = "default";
    document.onmouseup = null;
    document.onmousemove = null;
  }
}


const updatePieces = (gameRef,currentUserID,currentGameRef) => {
  // uing the above filter, if arr.length of local < arr.length db, write all roads not in local, then update $("#board").data()
  let currentGameID = currentGameRef.E_.path.segments[1];
  $("#boardPotentials-over").html("");
  $("#boardPotentials-under").html("");
  const gameFs = gameRef.data().board.faces;
  const gameEs = gameRef.data().board.edges;
  const gameVs = gameRef.data().board.vertices;
  let gamePhase = gameRef.data().gameState.phase;
  let currOrder = gameRef.data().gameState.order;
  // generate new pieces (roads & setts)
  let localBoard = $("#board").data();
  let localEs = filterEmptyPieces(localBoard.edges);
  let dbEs = filterEmptyPieces(gameEs);
  let newRoads = offsetArray(dbEs,localEs);
  newRoads.forEach(edge => {
    currentGameRef.collection("players").doc(edge.road).get().then(doc => {
      // build road on this edge with uid name and color
      $("#boardPieces").append(`<line class="road-${doc.id}" stroke="${doc.data().color}" stroke-width="1" stroke-linecap="round" x1="${edge.screen.u1}" y1="${edge.screen.v1}" x2="${edge.screen.u2}" y2="${edge.screen.v2}" />`);
      $(".boardContainer").html($(".boardContainer").html());
    });
  });
  let localVs = filterEmptyPieces(localBoard.vertices);
  let dbVs = filterEmptyPieces(gameVs);
  let newSetts = offsetArray(dbVs,localVs);
  newSetts.forEach(vertex => {
    currentGameRef.collection("players").doc(vertex.settlement.settler).get().then(doc => {
      if (vertex.settlement.type=="settlement") {
        $("#boardPieces").append(`<circle class="settlement-${doc.id}" fill="${doc.data().color}" r="1.5" cx="${vertex.screen.u}" cy="${vertex.screen.v}" />`);
      } else if (vertex.settlement.type=="city") {
        $("#boardPieces").append(`<circle class="city-${doc.id}" r="1.5" fill="${doc.data().color}" cx="${vertex.screen.u}" cy="${vertex.screen.v}" />`);
        $("#boardPieces").append(`<circle class="city-${doc.id}" r="2.5" fill="none" stroke="${doc.data().color}" stroke-width="0.5" cx="${vertex.screen.u}" cy="${vertex.screen.v}" />`);
      } $(".boardContainer").html($(".boardContainer").html());
    });
  });
  if (newRoads.length>0 || newSetts.length>0) {$("#board").data(gameRef.data().board);} // update board pieces in DOM
  // update the pieces generated/visible on the board during initial build phase
  if (gamePhase=="initial") {
    gameVs.forEach(vertex => {
      // create potentialSett for all non-null vertices if my userID == front of turn queue
      if (vertex.settlement.settler=="" && currOrder[0]==currentUserID) {
        currentGameRef.collection("players").doc(currentUserID).get().then(doc => {
          let settArr = doc.data().settlements;
          if (settArr.length==0 || (settArr.length==1 && gameRef.data().turns>=currOrder.length)) {
            $("#boardPotentials-over").append(`<circle class="potentialSett" cx="${vertex.screen.u}" cy="${vertex.screen.v}" r="1.625" onclick='selectSett(this,"${currentGameID}","${currentUserID}")' />`);
            $(".boardContainer").html($(".boardContainer").html());
          }
        });
      }
      // create potentialRoad at protrudes
      if (vertex.settlement.settler==currentUserID && gameRef.data().gameState.order[0]==currentUserID) {
        currentGameRef.collection("players").doc(currentUserID).get().then(doc => {
          let settArr = doc.data().settlements;
          if (settArr.length==1) {
            let protrudes = getProtrudes(vertex, gameEs);
            protrudes.forEach(pro => {
              if (pro.road=="") {
                $("#boardPotentials-under").append(`<line class="potentialRoad pR-${currentUserID} yesClick" onclick='selectRoad(this,"${currentGameID}","${currentUserID}")' x1="${pro.screen.u1}" y1="${pro.screen.v1}" x2="${pro.screen.u2}" y2="${pro.screen.v2}" />`);
                $(".boardContainer").html($(".boardContainer").html());
              }
            });
          } else if (settArr.length==2) {
            let sett2 = settArr[1];
            if (vertex.grid.x==sett2.grid.x && vertex.grid.y==sett2.grid.y && vertex.grid.z==sett2.grid.z) {
              let protrudes = getProtrudes(vertex, gameEs);
              protrudes.forEach(pro => {
                if (pro.road=="") {
                  $("#boardPotentials-under").append(`<line class="potentialRoad pR-${currentUserID} yesClick" onclick='selectRoad(this,"${currentGameID}","${currentUserID}")' x1="${pro.screen.u1}" y1="${pro.screen.v1}" x2="${pro.screen.u2}" y2="${pro.screen.v2}" />`);
                  $(".boardContainer").html($(".boardContainer").html());
                }
              });
            }
          }
        });
      }
    });
  }
  // update the pieces generated/visible on the board during normal turn
  else if (gamePhase=="normal" || gamePhase=="build") {
    currentGameRef.collection("players").get().then((querySnapshot) => {
      querySnapshot.forEach(doc => {
        // all gameEs operations
        let devRoad = ""; if (doc.data().devRoad==1) {devRoad="roadBuilding1";} else if (doc.data().devRoad==2) {devRoad="roadBuilding2";}
        let totRoads = myPieceTotal(gameEs,"road",doc.id);
        let totSetts = myPieceTotal(gameVs,"sett",doc.id);
        let totCitys = myPieceTotal(gameVs,"city",doc.id);
        gameEs.forEach(edge => {
          if (edge.road == doc.id) {
            // create potentialRoads for this player
            if (doc.id==currentUserID && doc.data().canBuild) {
              const adjEdges = getContinues(edge, gameEs); // fill an array with the 4 edge objects adjacent to the built upon road
              adjEdges.forEach((adjEdge, i) => {
                if (adjEdge.road !== "undefined") {
                  let hand = doc.data().cards; let canRoad = (hand.brick>0 && hand.lumber>0);
                  if (adjEdge.road == "" && totRoads<=15 && (canRoad || doc.data().devRoad>0)) {
                    $("#boardPotentials-under").append(`<line class="potentialRoad pR-${doc.id} ${devRoad} pRST-click" onclick='selectRoad(this,"${currentGameID}","${currentUserID}")' x1="${adjEdge.screen.u1}" y1="${adjEdge.screen.v1}" x2="${adjEdge.screen.u2}" y2="${adjEdge.screen.v2}" />`);
                    $(".boardContainer").html($(".boardContainer").html());
                  }
                }
              });
            }
          }
        });
        // all gameVs operations
        gameVs.forEach(vertex => {
          if (vertex.settlement.settler == doc.id) {
            // build potential city on this vertex with uid
            if (vertex.settlement.type == "settlement") {
              let hand = doc.data().cards; let canCity = (hand.grain>1 && hand.ore>2);
              if (vertex.settlement.settler==currentUserID && totCitys<=4  && doc.data().canBuild && canCity) {
                $("#boardPotentials-over").append(`<circle class="potentialCity pC-${doc.id}" fill="transparent" r="2.5" cx="${vertex.screen.u}" cy="${vertex.screen.v}" onclick='selectCity(this,"${currentGameID}","${currentUserID}")' />`);
                $(".boardContainer").html($(".boardContainer").html());
              }
            }
          }
          // determine if a vertex can be built on by testing the three protruding edges
          const protrudes = getProtrudes(vertex, gameEs);
          protrudes.forEach((protrude, i) => {
            let hand = doc.data().cards; let canSett = (hand.brick>0 && hand.lumber>0 && hand.grain>0 && hand.wool>0);
            if (protrude.road == currentUserID && vertex.settlement.settler == "" && totSetts<=5 && doc.data().canBuild && canSett) {
              $("#boardPotentials-over").append(`<circle class="potentialSett pS-${doc.id}" cx="${vertex.screen.u}" cy="${vertex.screen.v}" r="1.625" onclick='selectSett(this,"${currentGameID}","${currentUserID}")' />`);
              $(".boardContainer").html($(".boardContainer").html());
            }
          });
        });
      });
    });
    // this will cover token with robber if face.blocked==true
    gameFs.forEach((face, i) => {
      if (face.blocked) {
        let q = face.screen.q - 2.5; let r = face.screen.r + 1.5; // to center all one-digit numbers
        if (face.token.number>9) { q -= 2.5; } // to center all two-digit numbers
        let q2 = face.screen.q - (face.token.probability.length/1.25); let r2 = face.screen.r + 4; // to center all probability dots
        $("#boardPotentials-over").append(`
          <g class="robberPiece">
          <text x="${q}" y="${r}" font-size="8" fill="#4A4A4A" stroke="none">${face.token.number}</text>
          <text x="${q2}" y="${r2}" font-size="8" fill="#4A4A4A" stroke="none">${face.token.probability}</text>
          <path d="M${face.screen.q-5},${face.screen.r-5} ${face.screen.q+5},${face.screen.r+5} M${face.screen.q+5},${face.screen.r-5} ${face.screen.q-5},${face.screen.r+5}" stroke="#4A4A4A" stroke-width="0.4" />
          <circle r="7" stroke="#4A4A4A" fill="transparent" stroke-width="0.4" cx="${face.screen.q}" cy="${face.screen.r}" />
          </g>
        `);
        $(".boardContainer").html($(".boardContainer").html());
      }
    });
  }
}
const filterEmptyPieces = (pieces) => {
  let filtered = [];
  if (pieces!=undefined) {pieces.forEach(piece => {
    if (piece.hasOwnProperty('road')) {
      if (piece.road!="") {filtered.push(piece);}
    } else if (piece.hasOwnProperty('settlement')) {
      if (piece.settlement.settler!="" && piece.settlement.settler!=null) {filtered.push(piece);}
    }
  });} return filtered;
};
const offsetArray = (arr1,arr2) => {
  let offset = [];
  for (let i=0; i<arr1.length; i++) {
    let notInArr2 = true;
    for (let j=0; j<arr2.length; j++) {
      if ((arr1[i].grid.x==arr2[j].grid.x)&&(arr1[i].grid.y==arr2[j].grid.y)&&(arr1[i].grid.z==arr2[j].grid.z)) {
        if (arr1[i].hasOwnProperty('settlement')) {
          if (arr1[i].settlement.type==arr2[j].settlement.type) {notInArr2=false;}
        } else {notInArr2=false;}
      }
    } if (notInArr2) {offset.push(arr1[i]);}
  } return offset;
};
const myPieceTotal = (pieces,type,uID) => {
  let counter = 0;
  pieces.forEach(piece => {
    if (type=="road") {
      if (piece.road==uID) {counter++;}
    } else if (type=="sett") {
      if (piece.settlement.settler==uID && piece.settlement.type=="settlement") {counter++;}
    } else if (type=="city") {
      if (piece.settlement.settler==uID && piece.settlement.type=="city") {counter++;}
    }
  }); return counter;
};
function selectRoad(e,currentGameID,currentUserID) {
  let x1 = e.getAttribute("x1");
  let y1 = e.getAttribute("y1");
  let x2 = e.getAttribute("x2");
  let y2 = e.getAttribute("y2");
  let coords = {x1:x1,y1:y1,x2:x2,y2:y2};
  if ($(e).hasClass("activeRoad")) {
    $(e).removeClass("activeRoad");
    $(".button-check").off().removeClass("clickableButton");
  } else {
    $(".potentialRoad").removeClass("activeRoad");
    $(".potentialSett").removeClass("activeSett");
    $(".potentialCity").removeClass("activeCity");
    $("div").removeClass("activeButton");
    hideTrade(currentGameID,currentUserID);
    $(e).addClass("activeRoad");
    $(".button-check").addClass("clickableButton");
    acceptBuild(coords,e,currentGameID,currentUserID);
  }
}
function selectSett(e,currentGameID,currentUserID) {
  let cx = e.getAttribute("cx");
  let cy = e.getAttribute("cy");
  let coords = {x:cx,y:cy};
  if ($(e).hasClass("activeSett")) {
    $(e).removeClass("activeSett");
    $(".button-check").off().removeClass("clickableButton");
  } else {
    $(".potentialRoad").removeClass("activeRoad");
    $(".potentialSett").removeClass("activeSett");
    $(".potentialCity").removeClass("activeCity");
    $("div").removeClass("activeButton");
    $(e).addClass("activeSett");
    $(".button-check").addClass("clickableButton");
    acceptBuild(coords,e,currentGameID,currentUserID);
  }
}
function selectCity(e,currentGameID,currentUserID) {
  let cx = e.getAttribute("cx");
  let cy = e.getAttribute("cy");
  let coords = {x:cx,y:cy};
  if ($(e).hasClass("activeCity")) {
    $(e).removeClass("activeCity");
    $(".button-check").off().removeClass("clickableButton");
  } else {
    $(".potentialRoad").removeClass("activeRoad");
    $(".potentialSett").removeClass("activeSett");
    $(".potentialCity").removeClass("activeCity");
    $("div").removeClass("activeButton");
    $(e).addClass("activeCity");
    $(".button-check").addClass("clickableButton");
    acceptBuild(coords,e,currentGameID,currentUserID);
  }
}
function placeRobber(e,currentGameID,currentUserID) {
  if ($(e).hasClass("potentialRobber-clickable")) {
    if ($(e).hasClass("potentialRobber-clicked")) {
      $(".potentialRobber").removeClass("potentialRobber-clicked");
    } else {
      $(".potentialRobber").removeClass("potentialRobber-clicked");
      $(e).addClass("potentialRobber-clicked");
      $(".button-check").addClass("clickableButton");
      let cx = e.getAttribute("cx");
      let cy = e.getAttribute("cy");
      let coords = {x:cx,y:cy};
      acceptBuild(coords,e,currentGameID,currentUserID);
    }
  } //else { alert("mn-mmh ;)") }
}
function getContinues(edge, gameEs) { // returns 4 edges nearest to an edge (for determining road build sites)
  let contL1, contL2, contR1, contR2;
  if (edge.grid.z == "E") {
    contL1 = gameEs.filter(obj => {
      return ((obj.grid.x == edge.grid.x+1) && (obj.grid.y == edge.grid.y-1) && (obj.grid.z == "W"))
    })[0];
    contL2 = gameEs.filter(obj => {
      return ((obj.grid.x == edge.grid.x) && (obj.grid.y == edge.grid.y) && (obj.grid.z == "N"))
    })[0];
    contR1 = gameEs.filter(obj => {
      return ((obj.grid.x == edge.grid.x+1) && (obj.grid.y == edge.grid.y) && (obj.grid.z == "N"))
    })[0];
    contR2 = gameEs.filter(obj => {
      return ((obj.grid.x == edge.grid.x+1) && (obj.grid.y == edge.grid.y) && (obj.grid.z == "W"))
    })[0];
  }
  if (edge.grid.z == "N") {
    contL1 = gameEs.filter(obj => {
      return ((obj.grid.x == edge.grid.x-1) && (obj.grid.y == edge.grid.y) && (obj.grid.z == "E"))
    })[0];
    contL2 = gameEs.filter(obj => {
      return ((obj.grid.x == edge.grid.x) && (obj.grid.y == edge.grid.y) && (obj.grid.z == "W"))
    })[0];
    contR1 = gameEs.filter(obj => {
      return ((obj.grid.x == edge.grid.x+1) && (obj.grid.y == edge.grid.y-1) && (obj.grid.z == "W"))
    })[0];
    contR2 = gameEs.filter(obj => {
      return ((obj.grid.x == edge.grid.x) && (obj.grid.y == edge.grid.y) && (obj.grid.z == "E"))
    })[0];
  }
  if (edge.grid.z == "W") {
    contL1 = gameEs.filter(obj => {
      return ((obj.grid.x == edge.grid.x-1) && (obj.grid.y == edge.grid.y+1) && (obj.grid.z == "N"))
    })[0];
    contL2 = gameEs.filter(obj => {
      return ((obj.grid.x == edge.grid.x-1) && (obj.grid.y == edge.grid.y+1) && (obj.grid.z == "E"))
    })[0];
    contR1 = gameEs.filter(obj => {
      return ((obj.grid.x == edge.grid.x-1) && (obj.grid.y == edge.grid.y) && (obj.grid.z == "E"))
    })[0];
    contR2 = gameEs.filter(obj => {
      return ((obj.grid.x == edge.grid.x) && (obj.grid.y == edge.grid.y) && (obj.grid.z == "N"))
    })[0];
  }
  let continues = [];
  [contL1,contL2,contR1,contR2].forEach((obj, i) => { if (obj !== undefined) { continues.push(obj); } else { continues.push({screen:{u1:1000,v1:1000,u2:1000,v2:1000},grid:{x:1000,y:1000,z:""},road:"undefined"}); } });
  return continues;
  //return [contL1,contL2,contR1,contR2];
}
function getProtrudes(vertex, gameEs) { // returns 3 edges nearest to a vertex (for determining settlement build sites)
  let proE, proN, proW;
  if (vertex.grid.z == "L") {
    proE = gameEs.filter(obj => {
      return ((obj.grid.x == vertex.grid.x-1) && (obj.grid.y == vertex.grid.y+1) && (obj.grid.z == "E"))
    })[0];
    proN = gameEs.filter(obj => {
      return ((obj.grid.x == vertex.grid.x) && (obj.grid.y == vertex.grid.y) && (obj.grid.z == "W"))
    })[0];
    proW = gameEs.filter(obj => {
      return ((obj.grid.x == vertex.grid.x-1) && (obj.grid.y == vertex.grid.y+1) && (obj.grid.z == "N"))
    })[0];
  }
  if (vertex.grid.z == "R") {
    proE = gameEs.filter(obj => {
      return ((obj.grid.x == vertex.grid.x+1) && (obj.grid.y == vertex.grid.y) && (obj.grid.z == "N"))
    })[0];
    proN = gameEs.filter(obj => {
      return ((obj.grid.x == vertex.grid.x) && (obj.grid.y == vertex.grid.y) && (obj.grid.z == "E"))
    })[0];
    proW = gameEs.filter(obj => {
      return ((obj.grid.x == vertex.grid.x+1) && (obj.grid.y == vertex.grid.y) && (obj.grid.z == "W"))
    })[0];
  }
  let protrudes = [];
  [proE,proN,proW].forEach((obj, i) => { if (obj !== undefined) { protrudes.push(obj) } });
  return protrudes;
}
function getAdjacent(vertex, gameVs) { // returns 3 vertices nearest to a vertex (for nullifying building)
  let adjE, adjN, adjW;
  if (vertex.grid.z == "L") {
    adjE = gameVs.filter(obj => {
      return ((obj.grid.x == vertex.grid.x-1) && (obj.grid.y == vertex.grid.y+1) && (obj.grid.z == "R"))
    })[0];
    adjN = gameVs.filter(obj => {
      return ((obj.grid.x == vertex.grid.x-1) && (obj.grid.y == vertex.grid.y) && (obj.grid.z == "R"))
    })[0];
    adjW = gameVs.filter(obj => {
      return ((obj.grid.x == vertex.grid.x-2) && (obj.grid.y == vertex.grid.y+1) && (obj.grid.z == "R"))
    })[0];
  }
  if (vertex.grid.z == "R") {
    adjE = gameVs.filter(obj => {
      return ((obj.grid.x == vertex.grid.x+2) && (obj.grid.y == vertex.grid.y-1) && (obj.grid.z == "L"))
    })[0];
    adjN = gameVs.filter(obj => {
      return ((obj.grid.x == vertex.grid.x+1) && (obj.grid.y == vertex.grid.y-1) && (obj.grid.z == "L"))
    })[0];
    adjW = gameVs.filter(obj => {
      return ((obj.grid.x == vertex.grid.x+1) && (obj.grid.y == vertex.grid.y) && (obj.grid.z == "L"))
    })[0];
  }
  let adjacent = [];
  [adjE,adjN,adjW].forEach((obj, i) => { if (obj !== undefined) { adjacent.push(obj) } });
  return adjacent;
}
function getEndpoints(edge, gameVs) { // returns 2 vertices nearest to an edge (for checking road cutoffs)
  let endL, endR;
  if (edge.grid.z == "E") {
    endL = gameVs.filter(obj => {
      return ((obj.grid.x == edge.grid.x+1) && (obj.grid.y == edge.grid.y-1) && (obj.grid.z == "L"))
    })[0];
    endR = gameVs.filter(obj => {
      return ((obj.grid.x == edge.grid.x) && (obj.grid.y == edge.grid.y) && (obj.grid.z == "R"))
    })[0];
  }
  if (edge.grid.z == "N") {
    endL = gameVs.filter(obj => {
      return ((obj.grid.x == edge.grid.x-1) && (obj.grid.y == edge.grid.y) && (obj.grid.z == "R"))
    })[0];
    endR = gameVs.filter(obj => {
      return ((obj.grid.x == edge.grid.x+1) && (obj.grid.y == edge.grid.y-1) && (obj.grid.z == "L"))
    })[0];
  }
  if (edge.grid.z == "W") {
    endL = gameVs.filter(obj => {
      return ((obj.grid.x == edge.grid.x) && (obj.grid.y == edge.grid.y) && (obj.grid.z == "L"))
    })[0];
    endR = gameVs.filter(obj => {
      return ((obj.grid.x == edge.grid.x-1) && (obj.grid.y == edge.grid.y) && (obj.grid.z == "R"))
    })[0];
  }
  let endpoints = [];
  [endL,endR].forEach((obj, i) => { if (obj !== undefined) { endpoints.push(obj) } });
  return endpoints;
}
function getTouches(vertex, gameFs) { // returns 3 faces touching a vertex (for distributing resources)
  let adjE, adjN, adjW;
  if (vertex.grid.z == "L") {
    adjE = gameFs.filter(obj => {
      return ((obj.grid.x == vertex.grid.x-1) && (obj.grid.y == vertex.grid.y+1))
    })[0];
    adjN = gameFs.filter(obj => {
      return ((obj.grid.x == vertex.grid.x-1) && (obj.grid.y == vertex.grid.y))
    })[0];
    adjW = gameFs.filter(obj => {
      return ((obj.grid.x == vertex.grid.x) && (obj.grid.y == vertex.grid.y))
    })[0];
  }
  if (vertex.grid.z == "R") {
    adjE = gameFs.filter(obj => {
      return ((obj.grid.x == vertex.grid.x) && (obj.grid.y == vertex.grid.y))
    })[0];
    adjN = gameFs.filter(obj => {
      return ((obj.grid.x == vertex.grid.x+1) && (obj.grid.y == vertex.grid.y-1))
    })[0];
    adjW = gameFs.filter(obj => {
      return ((obj.grid.x == vertex.grid.x+1) && (obj.grid.y == vertex.grid.y))
    })[0];
  }
  let touches = [];
  [adjE,adjN,adjW].forEach((obj, i) => { if (obj !== undefined) { touches.push(obj) } });
  return touches;
}
function getCorners(face, gameVs) { // returns 6 vertices surrounding a face (for distributing resources)
  let c1,c2,c3,c4,c5,c6; // ordered like a clock from 1:00 around clockwise
  c1 = gameVs.filter(obj => {
    return ((obj.grid.x == face.grid.x+1) && (obj.grid.y == face.grid.y-1) && (obj.grid.z == "L"))
  })[0];
  c2 = gameVs.filter(obj => {
    return ((obj.grid.x == face.grid.x) && (obj.grid.y == face.grid.y) && (obj.grid.z == "R"))
  })[0];
  c3 = gameVs.filter(obj => {
    return ((obj.grid.x == face.grid.x+1) && (obj.grid.y == face.grid.y) && (obj.grid.z == "L"))
  })[0];
  c4 = gameVs.filter(obj => {
    return ((obj.grid.x == face.grid.x-1) && (obj.grid.y == face.grid.y+1) && (obj.grid.z == "R"))
  })[0];
  c5 = gameVs.filter(obj => {
    return ((obj.grid.x == face.grid.x) && (obj.grid.y == face.grid.y) && (obj.grid.z == "L"))
  })[0];
  c6 = gameVs.filter(obj => {
    return ((obj.grid.x == face.grid.x-1) && (obj.grid.y == face.grid.y) && (obj.grid.z == "R"))
  })[0];
  return [c1,c2,c3,c4,c5,c6];
}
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

const countPieces = (gameRef,currentUserID,currentGameRef) => {
  const gameFs = gameRef.data().board.faces;
  const gameEs = gameRef.data().board.edges;
  const gameVs = gameRef.data().board.vertices;
  let playerMeasurements = []; let lrHolder='', lrLength=4, laHolder='', laLength=2;
  currentGameRef.collection("players").get().then(function(querySnapshot) {
    querySnapshot.forEach(function(playerRef) {
      let roadLength = getLongestRoad(gameEs,gameVs,playerRef.id).length;
      let longest = playerRef.data().longestRoad, largest = playerRef.data().largestArmy;
      if (longest) {lrHolder=playerRef.id; lrLength = playerRef.data().road;}
      if (largest) {laHolder=playerRef.id; laLength = playerRef.data().army;}
      playerMeasurements.push({id: playerRef.id, road: roadLength, army: playerRef.data().army, vp: 0, longest: longest, largest: largest});
    });
    gameVs.forEach((vertex, i) => {
      if (vertex.settlement.type == "settlement") {
        let getObjIndex = (obj) => (obj.id == vertex.settlement.settler);
        let objIndex = playerMeasurements.findIndex(getObjIndex);
        playerMeasurements[objIndex].vp+=1; // +1 at pM index of player with settlement on this vertex
      } else if (vertex.settlement.type == "city") {
        let getObjIndex = (obj) => (obj.id == vertex.settlement.settler);
        let objIndex = playerMeasurements.findIndex(getObjIndex);
        playerMeasurements[objIndex].vp+=2; // +2 at pM index of player with city on this vertex
      }
    });
    // the below lines determine which userID currently has the longest road
    playerMeasurements.forEach((pM, i) => {
      if (pM.road > lrLength) { lrHolder = pM.id; lrLength = pM.road; pM.longest = true; }
      if (pM.army > laLength) { laHolder = pM.id; laLength = pM.army; pM.largest = true; }
    });
    playerMeasurements.forEach((pM, i) => {if(pM.id!=lrHolder){pM.longest=false;}if(pM.id!=laHolder){pM.largest=false;}});
    // the below assigns the local values determined in the pMs to the db
    playerMeasurements.forEach((pM, i) => {
      currentGameRef.collection("players").doc(pM.id).update({ road: pM.road, vp: pM.vp, longestRoad: pM.longest, largestArmy: pM.largest });
    });
  });
}

const getLongestRoad = (gameEs,gameVs,uID) => {
  let allRoads = [];
  gameEs.forEach(edge => {
    if (edge.road==uID) {
      //console.log(`> ${edge.grid.x},${edge.grid.y} ${edge.grid.z}`);
      allRoads.push(followRoad([edge],gameEs,gameVs));
    }
  }); let allNewRoads = [];
  // complicated chunk for splitting up any roads intercepted by foreign settlement
  allRoads.forEach((road,i) => {
    let thereWasNoInterception = true;
    if (road.length>1) {for (let j=0; j<road.length; j++) { let edge = road[j];
      let pt = getEndpoints(edge,gameVs)[0];
      let intercept = getEndpoints(edge,gameVs)[0].settlement.settler;
      if (intercept!="" && intercept!=null && intercept!=edge.road) {
        let split1 = road.slice(0,j+1), split2 = road.slice(j+1);
        if (split1.length>split2.length) {allNewRoads.push(split1);} else {allNewRoads.push(split2);}
        thereWasNoInterception = false; break;
      }
    }} if (thereWasNoInterception) {allNewRoads.push(road);}
  }); let longestRoad=[]; let bestLength = 0;
  // compare all road lengths to one another
  allNewRoads.forEach(road => {
    if (road.length>bestLength) {bestLength=road.length; longestRoad=road;}
  }); return longestRoad;
};
const followRoad = (roadArr,gameEs,gameVs) => {
  let thisRoad = roadArr[roadArr.length-1];
  let nextRoads = getContinues(thisRoad,gameEs);
  if (roadArr.length>1) { nextRoads = continueForward(roadArr,gameEs,gameVs); }
  for (let i=0; i<nextRoads.length; i++) {
    let cont = nextRoads[i];
    if (cont.road==roadArr[0].road && !isInArray(cont,roadArr)) {
      //console.log(`| ${cont.grid.x},${cont.grid.y} ${cont.grid.z}`);
      roadArr.push(cont);
      return followRoad(roadArr,gameEs,gameVs);
    }
  } return roadArr;
};
const isSameEdge = (e1,e2) => {
  if (e1.grid.x==e2.grid.x && e1.grid.y==e2.grid.y && e1.grid.z==e2.grid.z) {return true;}
  else {return false;}
};
const isInArray = (edge,roadArr) => {
  let sureIs = false;
  roadArr.forEach(road => {
    if (road.grid.x==edge.grid.x && road.grid.y==edge.grid.y && road.grid.z==edge.grid.z) {sureIs=true;}
  }); return sureIs;
};
const continueForward = (roadArr,gameEs,gameVs) => {
  let prevRoad = roadArr[roadArr.length-2];
  let thisRoad = roadArr[roadArr.length-1];
  let allConts = getContinues(thisRoad,gameEs);
  if (isSameEdge(allConts[0],prevRoad)||isSameEdge(allConts[1],prevRoad)) {
    return [allConts[2],allConts[3]];
  } else if (isSameEdge(allConts[2],prevRoad)||isSameEdge(allConts[3],prevRoad)) {
    return [allConts[0],allConts[1]];
  } else {console.log("somehow the previous road was on neither side?");}
};
/*function measureRoad(roadStart, allEdges, allVertices) {
  //console.log(`starting at ${roadStart.grid.x},${roadStart.grid.y} ${roadStart.grid.z}`);
  let userID = roadStart.road;
  let conts = getContinues(roadStart, allEdges);
  if ((conts[0].road=="" && conts[1].road=="") || (conts[2].road=="" && conts[3].road=="")) { // only start counting from starts
    let travelTotals = [0,0,0,0];
    conts.forEach((cont, i) => {
      if (cont.road == userID) {
        if ((roadStart.grid.z=="E" && cont.grid.z=="W") || (roadStart.grid.z=="W" && cont.grid.z=="E")) {
          if (i==0 || i==1) {
            travelTotals[i] = travel([roadStart,cont], allEdges, allVertices, "R", 2, 0)-1;
          } else if (i==2 || i==3) {
            travelTotals[i] = travel([roadStart,cont], allEdges, allVertices, "L", 2, 0)-1;
          }
        } else {
          if (i==0 || i==1) {
            travelTotals[i] = travel([roadStart,cont], allEdges, allVertices, "L", 2, 0)-1;
          } else if (i==2 || i==3) {
            travelTotals[i] = travel([roadStart,cont], allEdges, allVertices, "R", 2, 0)-1;
          }
        }
      }
    });
    //return travelTotals;
    let travelL, travelR;
    if (travelTotals[0] >= travelTotals[1]) { travelL = travelTotals[0]; } else { travelL = travelTotals[1]; }
    if (travelTotals[2] >= travelTotals[3]) { travelR = travelTotals[2]; } else { travelR = travelTotals[3]; }
    return (1+travelL+travelR);
  } else if (false) { // isolate single full loop edge case

  } else {
    return 0;
  }
}
function travel(stack, allEdges, allVertices, direction, max, split) {
  //console.log(`  to ${stack[stack.length-1].grid.x},${stack[stack.length-1].grid.y} ${stack[stack.length-1].grid.z}`);
  let conts = getContinues(stack[stack.length-1], allEdges);
  let ends = getEndpoints(stack[stack.length-1], allVertices);
  let contTop, contBot, directionTop, directionBot;
  // assign continuations being considered from input direction
  if (direction == "L") {      contTop = conts[0]; contBot = conts[1]; }
  else if (direction == "R") { contTop = conts[2]; contBot = conts[3]; }
  // check for loop resulting from last split
  if (contTop.grid.x==stack[split].grid.x && contTop.grid.y==stack[split].grid.y && contTop.grid.z==stack[split].grid.z) { return stack.length; }
  else if (contBot.grid.x==stack[split].grid.x && contBot.grid.y==stack[split].grid.y && contBot.grid.z==stack[split].grid.z) { return stack.length; }
  // stop measuring if intercepted by a foreign settlement
  if ((ends[0].settlement.settler!=="" && ends[0].settlement.settler!==stack[0].road && ends[0].settlement.settler!==null) || (ends[1].settlement.settler!=="" && ends[1].settlement.settler!==stack[0].road  && ends[1].settlement.settler!==null)) {
    return stack.length+1;
  }
  else if (stack.length>20) { // catch an infinite loop before its too late!
    return 6;
  }
  else if (contTop.road == stack[0].road && contBot.road == stack[0].road) { // two roads diverge on a gameboard edge!
    let totals = [0,0]; let newDirection;
    let bothConts = [contTop,contBot];
    let setLength = stack.length;
    bothConts.forEach((cont, i) => {
      if ((stack[stack.length-1].grid.z=="E" && cont.grid.z=="W") || (stack[stack.length-1].grid.z=="W" && cont.grid.z=="E")) {
        if (direction == "L") { newDirection = "R"; } else { newDirection = "L"; }
      } else { newDirection = direction; }
      stack.splice(setLength);
      stack.push(cont);
      totals[i] = travel(stack, allEdges, allVertices, newDirection, max, stack.length-1);
      stack.pop();
    });
    if (totals[0]>totals[1]) {return totals[0];} else {return totals[1];}
  }
  else if (contTop.road == stack[0].road) { // no divergence, continue forward from contTop
    let newDirection;
    if ((stack[stack.length-1].grid.z=="E" && contTop.grid.z=="W") || (stack[stack.length-1].grid.z=="W" && contTop.grid.z=="E")) {
      if (direction == "L") { newDirection = "R"; } else { newDirection = "L"; }
    } else { newDirection = direction; }
    stack.push(contTop);
    return travel(stack, allEdges, allVertices, newDirection, stack.length, split);
  }
  else if (contBot.road == stack[0].road) { // no divergence, continue forward from contBot
    let newDirection;
    if ((stack[stack.length-1].grid.z=="E" && contBot.grid.z=="W") || (stack[stack.length-1].grid.z=="W" && contBot.grid.z=="E")) {
      if (direction == "L") { newDirection = "R"; } else { newDirection = "L"; }
    } else { newDirection = direction; }
    stack.push(contBot);
    return travel(stack, allEdges, allVertices, newDirection, stack.length, split);
  }
  else { // end of road, let the lastSplitIndex know where we gave up
    if (stack.length > max) {return stack.length;} else {return max;}
  }
  // contTop.grid.x==stack[0].grid.x && contTop.grid.y==stack[0].grid.y && contTop.grid.z==stack[0].grid.z || contBot.grid.x==stack[0].grid.x && contBot.grid.y==stack[0].grid.y && contBot.grid.z==stack[0].grid.z
}*/
/*
let interval;
const playMusic = (gameRef,currentUserID,currentGameRef) => {
  let game = gameRef.data();
  let quaver = 6;
  let tonic = 220; // Hz
  let notes = ["a","b","c","d","e","f","g","A","B","C","D","E","F","G"];
  let steps = [2,2,2,1,2,2,1,2,2,2,1,2,2];
  let lydian = {};
  let bass = {};
  let ii = 0;
  notes.forEach((note,i) => {
    lydian[note] = tonic*(Math.pow(2,(ii/12)));
    bass[note] = (tonic/2)*(Math.pow(2,(ii/12)));
    ii+=steps[i];
  });
  notes.push("-");
  let score = "";
  let bassline = "";
  for (var i=0; i<4; i++) {
    let whichNote = (Math.floor(Math.random()*5)*2);
    score += notes[whichNote];
    if (i==1) {bassline += notes[whichNote];}
  }
  score += score;
  for (var i=0; i<8; i++) {
    let whichNote = (Math.floor(Math.random()*4)*2)+1;
    score += notes[whichNote];
    if (i==1 || i==5) {bassline += notes[whichNote];}
  }
  score += score;
  for (var i=0; i<8; i++) {
    let whichNote = (Math.floor(Math.random()*5)*2)+3;
    score += notes[whichNote];
    if (i==1 || i==5) {bassline += notes[whichNote];}
  }
  for (var i=0; i<8; i++) {
    let whichNote = (Math.floor(Math.random()*4)*2)+2;
    score += notes[whichNote];
    if (i==1 || i==5) {bassline += notes[whichNote];}
  }
  score = score+score.substr(-16);
  score += score;
  for (var i=0; i<32; i++) {
    let whichNote = (Math.floor(Math.random()*5)*2)+1;
    score += notes[whichNote];
    if (i==1 || i==5 || i==9 || i==12) {bassline += notes[whichNote];}
  }
  score = score+score.substr(-32);

  let audio = new (window.AudioContext || window.webkitAudioContext)();
  let position = 0, position2 = 0;
  let scale = lydian;
  let song = score;

  clearInterval(interval);
  if (game.gameState.phase=="initial" && game.turns<=game.players.length) {interval = setInterval(playLong, 1000 / (quaver/4));}
  else if (game.gameState.phase=="initial") {interval = setInterval(playLong, 1000 / (quaver/2));}
  else if (game.gameState.phase=="normal") {interval = setInterval(play, 1000 / quaver);}
  else if (game.gameState.phase=="build") {interval = setInterval(playShort, 1000 / (quaver/2));}
  else {interval = setInterval(play, 1000 / quaver);}
  audio.suspend();
  currentGameRef.collection("players").doc(currentUserID).get().then(doc => {
    if (doc.data().audio) {
      audio.resume();
    }
  });


  function createOscillator(freq,decayT) {
    let attack = 10;
    let decay = decayT;
    let gain = audio.createGain();
    let osc = audio.createOscillator();

    gain.connect(audio.destination);
    gain.gain.setValueAtTime(0, audio.currentTime);
    gain.gain.linearRampToValueAtTime(1, audio.currentTime + attack / 1000);
    gain.gain.linearRampToValueAtTime(0, audio.currentTime + decay / 1000);

    osc.frequency.value = freq;
    osc.type = "triangle";
    osc.connect(gain);
    osc.start(0);

    setTimeout(function() {
      osc.stop(0);
      osc.disconnect(gain);
      gain.disconnect(audio.destination);
    }, decay)
  }

  function play() {
    let note = song.charAt(position);
    let freq = scale[note];
    position += 1;
    if (position >= song.length) {
      position = 0;
    }
    if (freq) {
      createOscillator(freq,250);
    }
  }
  function playShort() {
    let note = song.charAt(position);
    let freq = scale[note];
    position += 1;
    if (position >= song.length) {
      position = 0;
    }
    if (freq) {
      createOscillator(freq,80);
    }
  }
  function playLong() {
    let note = song.charAt(position);
    let freq = scale[note];
    position += 1;
    if (position >= song.length) {
      position = 0;
    }
    if (freq) {
      createOscillator(freq,900);
    }
  }

  // below function triggered by clicking on music icon
  $("#showMusicButton").on('click', function() {
    if ($(this).hasClass("play-pause")) {
      audio.resume();
      $("#showMusicButton").addClass("play-pause");
      $("#showMusicButton").find(".iconHide").html("MUTE");
      $(".crossOut").hide();
      currentGameRef.collection("players").doc(currentUserID).update({audio: true});
    } else {
      audio.suspend();
      $("#showMusicButton").removeClass("play-pause");
      $("#showMusicButton").find(".iconHide").html("PLAY");
      $(".crossOut").show();
      currentGameRef.collection("players").doc(currentUserID).update({audio: false});
    }
  });
}
const checkAudio = (playerRefs,currentUserID,currentGameRef) => {
  playerRefs.forEach(playerRef => {
    if (playerRef.id==currentUserID) {
      let status = playerRef.data().audio;
      if (status) {
        $("#showMusicButton").removeClass("play-pause");
        $("#showMusicButton").find(".iconHide").html("MUTE");
        $(".crossOut").hide();
      } else {
        $("#showMusicButton").addClass("play-pause");
        $("#showMusicButton").find(".iconHide").html("PLAY");
        $(".crossOut").show();
      }
    }
  });
};
*/


/*
GRAVEYARD


class Line {
  constructor(a_, b_) {
    this.a = a_;
    this.b = b_;
  }
}
const originHex = new Hex(0,0,0);
const hex2Layout = new Layout(0,-1,0);
hexArray.push(new Hex(hex2Layout.x,hex2Layout.y,0));
const hex3Layout = new Layout(-1,2,0);
hexArray.push(new Hex(hex3Layout.x,hex3Layout.y,0));


hexArray.forEach((hex, i) => {
  Object.assign(faces[i], { terrain:{resource: resourceNames[i], color: terrain[i]}, token:{number: numberTokens[i], probability: probDots[i]} });
  let q = hex.screen.q - 2.5; let r = hex.screen.r + 2.5; // to center all one-digit numbers
  if (numberTokens[i]>9) { q -= 2.5; } // to center all two-digit numbers
  let q2 = hex.screen.q - (probDots[i].length/1.25); let r2 = hex.screen.r + 5; // to center all probability dots
  $(".boardSpace").append(//'<circle cx="'+q+'" cy="'+r+'" r="5" stroke="white" stroke-width="0.5" fill="white" />'+
  `<text title="${i}" x="${q}" y="${r}" font-size="8" fill="${terrain[i]}" stroke="none">${numberTokens[i]}</text>
  <text title="${i}" x="${q2}" y="${r2}" font-size="8" fill="${terrain[i]}" stroke="none">${probDots[i]}</text>`);
});


function zoomBoard() {
  $(".boardContainer").draggable()
  const rate = 60;
  let currWidth = parseInt($(".boardContainer").css("width").slice(0,3));
  let currLeft = parseInt($(".boardContainer").css("left").slice(0,3));
  let currTop = 0;
  const initialVals = [currWidth,currLeft,currTop];
  $(".boardZoom-in").click(function() {
    currWidth += rate;
    currTop -= rate/2;
    currLeft -= rate/2;
    $(".boardContainer").css("width",currWidth+"px");
    $(".boardContainer").css("top",currTop+"px");
    $(".boardContainer").css("left",+currLeft+"px");
  });
  $(".boardZoom-out").click(function() {
    currWidth -= rate;
    currTop += rate/2;
    currLeft += rate/2;
    $(".boardContainer").css("width",currWidth+"px");
    $(".boardContainer").css("top",currTop+"px");
    $(".boardContainer").css("left",+currLeft+"px");
  });
  $(".boardZoom-none").click(function() {
    currWidth = initialVals[0];
    currTop = initialVals[2];
    currLeft = initialVals[1];
    $(".boardContainer").css("width",currWidth+"px");
    $(".boardContainer").css("top",currTop+"px");
    $(".boardContainer").css("left",+currLeft+"px");
  });
}

*/

/*function measureRoad(edge, allEdges, userID) {
  let conts = getContinues(edge, allEdges);
  if (conts[0].road=="" && conts[1].road=="" && conts[2].road=="" && conts[3].road=="") {
    return 1;
  } else if (conts[0].road=="" && conts[1].road=="") { // if origin road with nothing on the LEFT
    let total = travelRightward(edge, allEdges, userID, 1);
    return total;
  } else if (conts[2].road=="" && conts[3].road=="") { // if origin road with nothing on the RIGHT
    let total = travelLeftward(edge, allEdges, userID, 1);
    return total;
  } else { return null } // return null when not a start/end road
}
function travelRightward(edge, allEdges, userID, counter) {
  let contsR = [getContinues(edge, allEdges)[2], getContinues(edge, allEdges)[3]];
  if (contsR[0].road==userID && contsR[1].road==userID) {
    if (edge.grid.z=="E") {
      let up = travelRightward(contsR[0], allEdges, userID, counter+1);
      let down = travelLeftward(contsR[1], allEdges, userID, counter+1);
      if (up >= down) { return up; } else { return down; }
    } else if (edge.grid.z=="W") {
      let up = travelLeftward(contsR[0], allEdges, userID, counter+1);
      let down = travelRightward(contsR[1], allEdges, userID, counter+1);
      if (up >= down) { return up; } else { return down; }
    } else {
      let up = travelRightward(contsR[0], allEdges, userID, counter+1);
      let down = travelRightward(contsR[1], allEdges, userID, counter+1);
      if (up >= down) { return up; } else { return down; }
    }
  } else if (contsR[0].road==userID) {
    if (edge.grid.z=="W" && edge.grid.z=="N") {
      return travelRightward(contsR[0], allEdges, userID, counter+1);
    } else if (edge.grid.z=="E") {
      return travelLeftward(contsR[0], allEdges, userID, counter+1);
    }
  } else if (contsR[1].road==userID) {
    if (edge.grid.z=="W" && edge.grid.z=="N") {
      return travelRightward(contsR[1], allEdges, userID, counter+1);
    } else if (edge.grid.z=="E") {
      return travelLeftward(contsR[1], allEdges, userID, counter+1);
    }
  } return counter;
}
function travelLeftward(edge, allEdges, userID, counter) {
  let contsL = getContinues(edge, allEdges);
  if (contsL[0].road==userID && contsL[1].road==userID) {
    if (edge.grid.z=="E") {
      let up = travelRightward(contsL[0], allEdges, userID, counter+1);
      let down = travelLeftward(contsL[1], allEdges, userID, counter+1);
      if (up >= down) { return up; } else { return down; }
    } else if (edge.grid.z=="W") {
      let up = travelLeftward(contsL[0], allEdges, userID, counter+1);
      let down = travelRightward(contsL[1], allEdges, userID, counter+1);
      if (up >= down) { return up; } else { return down; }
    } else {
      let up = travelLeftward(contsL[0], allEdges, userID, counter+1);
      let down = travelLeftward(contsL[1], allEdges, userID, counter+1);
      if (up >= down) { return up; } else { return down; }
    }
  } else if (contsL[0].road==userID) {
    if (edge.grid.z=="E" && edge.grid.z=="N") {
      return travelLeftward(contsL[0], allEdges, userID, counter+1);
    } else if (edge.grid.z=="W") {
      return travelRightward(contsL[0], allEdges, userID, counter+1);
    }
  } else if (contsL[1].road==userID) {
    if (edge.grid.z=="E" && edge.grid.z=="N") {
      return travelLeftward(contsL[1], allEdges, userID, counter+1);
    } else if (edge.grid.z=="W") {
      return travelRightward(contsL[1], allEdges, userID, counter+1);
    }
  } return counter;
}*/
