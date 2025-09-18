// THIS FILE CONTAINS JS THAT MAKES THE UI INTERACTIVE

// a function to make the buttons come round
const buttonFunctions = (players,currentUserID,currentGameRef) => {
  currentGameRef.get().then(doc => {
    let gamePhase = doc.data().gameState.phase;
    let gameTurnID = doc.data().gameState.order[0];
    let buildPhaseReady = doc.data().gameState.ready;
    players.forEach(playerRef => {
      const player = playerRef.data();
      const playerID = playerRef.id;

      if (currentUserID==playerID) {
        if (gamePhase=="initial") {
          $(".button-quit").on('click', function() { changeButton($(this),currentGameRef,currentUserID); });
        } else if (gamePhase=="normal" || (gamePhase=="build" && buildPhaseReady)) {
          // what happens to all players
          if (player.devRoad==1) { $(`.pR-${currentUserID}`).addClass("roadBuilding1"); }
          else if (player.devRoad==2) { $(`.pR-${currentUserID}`).addClass("roadBuilding2"); }
          else { $(`.pR-${currentUserID}`).removeClass("roadBuilding2"); }
          $(`.pR-${currentUserID}`).addClass("pRST-click");
          $(".button-quit").on('click', function() { changeButton($(this),currentGameRef,currentUserID); });

          // things to do
          if (player.canRoll && player.myTurn) {
            $(".button-dice").addClass("clickableButton"); // make dice roll button LOOK clickable
            $(".button-dice").off(); // prevent binding of multiple click event listeners
            $(".button-dice").on('click', function() { // make dice roll button clickable
              $(this).addClass("spinClass");
              setTimeout(function(){$(".button-dice").removeClass("spinClass").removeClass("clickableButton");},550);
              //$(".spinClass").one('webkitTransitionEnd msTransitionEnd transitionend', function(e) {$(".button-dice").removeClass("clickableButton").removeClass("spinClass");})
              let dice = [Math.floor(Math.random()*6)+1,Math.floor(Math.random()*6)+1]; // roll dice
              // add action taken (dice roll) to game log
              let diceTotal = dice[0]+dice[1]; let diceMessage;
              if ((diceTotal == 8) || (diceTotal == 11)) { diceMessage = "an "+diceTotal; } else { diceMessage = "a "+diceTotal; } // proper grammar for game log
              currentGameRef.get().then(doc => {
                let gameLog = doc.data().gameLog;
                gameLog.push(`<p>${player.username} rolled ${diceMessage}.</p>`);
                currentGameRef.update({dice: dice, gameLog: gameLog});
              });
              // transition current player from roll state to build state
              currentGameRef.collection("players").doc(playerRef.id).update({ canRoll: false, canBuild: true });
              // distribute resources to all players based on what was rolled
              currentGameRef.get().then(function(doc) {
                const gameFs = doc.data().board.faces;
                const gameVs = doc.data().board.vertices;
                const players = doc.data().players;
                let allocator = {};
                players.forEach(player => {allocator[player]={brick:0,lumber:0,grain:0,wool:0,ore:0}});
                gameFs.forEach((face, i) => {
                  if (face.token.number==diceTotal && !face.blocked) {
                    corners = getCorners(face, gameVs);
                    corners.forEach(corner => {
                      let resource = face.terrain.resource;
                      let nestedCard = `cards.${resource}`;
                      if (corner.settlement.settler!=="" && corner.settlement.settler!==null) {
                        if (corner.settlement.type=="settlement") {
                          allocator[corner.settlement.settler][resource] += 1;
                        } else if (corner.settlement.type=="city") {
                          allocator[corner.settlement.settler][resource] += 2;
                        }
                      }
                    });
                  }
                });
                for (let plyr in allocator) {
                  if (sum(allocator[plyr])>0) {
                    currentGameRef.collection("players").doc(plyr).get().then(playerRef => {
                      let cards = playerRef.data().cards;
                      let msg = `${playerRef.data().username} received`;
                      for (let res in allocator[plyr]) {
                        if (allocator[plyr][res]>0) {
                          cards[res] += allocator[plyr][res];
                          msg += ` ${allocator[plyr][res]} ${res},`
                        }
                      }
                      msg = msg.slice(0,-1)+".";
                      currentGameRef.collection("players").doc(plyr).update({cards:cards}).then(() => {
                        sendToGameLog(currentGameRef,msg);
                      });
                    });
                  }
                }
              });
              // move robber if it's a 7
              if (diceTotal==7) {
                let hasTooManyCards = [];
                players.forEach(playerRef => {
                  let howManyCards = sum(playerRef.data().cards);
                  if (howManyCards>7) {hasTooManyCards.push(playerRef.id);}
                });
                let isRobPend = false;
                if (hasTooManyCards.length==0) {isRobPend=true; $(".genAlert").html("Move the robber.").slideDown().delay(2000).slideUp();}
                else {$(".genAlert").html("Wait for opponent discard before placing robber.").slideDown().delay(2000).slideUp();}
                currentGameRef.update({ mustDiscardHalf: hasTooManyCards, robberPending: isRobPend }); // trigger halving of cards in users.js's updateDice()
                currentGameRef.collection("players").doc(currentUserID).update({ canBuild: true }); // change user data to refresh button visibility
              }
            });
          } else { $(".button-dice").off().removeClass("clickableButton"); }

          if (player.myTurn) {
            currentGameRef.get().then(doc => {
              let isHalved;
              if (doc.data().mustDiscardHalf.length>0) {isHalved = false;} else {isHalved = true;} // only allow turn to commence if cards have all bee disposed of
              let robPend = doc.data().robberPending;

              // for DEV CARD button
              if (player.cards.grain>0 && player.cards.wool>0 && player.cards.ore>0 && isHalved && player.canBuild) {
                $(".button-dev").addClass("clickableButton"); // make dev card button LOOK clickable
                $(".button-dev").off(); // prevent binding of multiple click event listeners
                $(".button-dev").on('click', function() { //make dev card button clickable
                  changeButton($(this),currentGameRef,currentUserID);
                });
              } else { $(".button-dev").off().removeClass("clickableButton"); }

              // for TRADE button
              if (sum(player.cards)>0 && isHalved && gamePhase!=="build" && player.canBuild) {
                let tradeCards = {brick:player.cards.brick,lumber:player.cards.lumber,grain:player.cards.grain,wool:player.cards.wool,ore:player.cards.ore};
                let antiCards = {brick:0,lumber:0,grain:0,wool:0,ore:0};
                $(".button-trade").addClass("clickableButton"); // make trade button LOOK clickable
                $(".button-trade").off(); // prevent binding of multiple click event listeners
                $(".button-trade").on('click', function() { //make trade button clickable
                  changeButton($(this),currentGameRef,currentUserID);
                  if ($(this).hasClass("activeButton")) { $(".resCard").addClass("clickableCard").prepend(`<div class="resCard-anti">0</div>`); }
                  else { $(".resCard").removeClass("clickableCard"); }
                  tradeCards = {brick:player.cards.brick,lumber:player.cards.lumber,grain:player.cards.grain,wool:player.cards.wool,ore:player.cards.ore};
                  antiCards = {brick:0,lumber:0,grain:0,wool:0,ore:0};
                });
                // deal with my own hand in a trade
                $(".resCard").off(); // prevent binding of multiple click event listeners
                $(".resCard").on('click', function(e) {
                  e.stopPropagation();
                  let clickedRes = $(this).attr("id").substr(4);
                  if ($(this).hasClass("clickableCard") && antiCards[clickedRes]<player.cards[clickedRes]) {
                    antiCards[clickedRes]+=1;
                    tradeCards[clickedRes]-=1;
                    $(this).html(`<div class="resCard-anti ${clickedRes}Border">${antiCards[clickedRes]}</div>${tradeCards[clickedRes]}`);
                    if (antiCards[clickedRes]>0) {$(`#res-${clickedRes}`).find(".resCard-anti").show();}
                    if (antiCards[clickedRes]==player.cards[clickedRes]) { $(`#res-${clickedRes}`).addClass("emptyPile noClick"); }
                    checkTrade(currentUserID,currentGameRef);
                  }
                });
                $(".resCard").on('click', ".resCard-anti", function(e) {
                  e.stopPropagation();
                  let clickedRes = $(this).parent().attr("id").substr(4);
                  antiCards[clickedRes]-=1;
                  tradeCards[clickedRes]+=1;
                  $(this).parent().html(`<div class="resCard-anti">${antiCards[clickedRes]}</div>${tradeCards[clickedRes]}`);
                  if (antiCards[clickedRes]>0) {$(`#res-${clickedRes}`).find(".resCard-anti").show();}
                  if (antiCards[clickedRes]<player.cards[clickedRes]) { $(`#res-${clickedRes}`).removeClass("emptyPile noClick"); }
                  checkTrade(currentUserID,currentGameRef);
                });
              } else { $(".button-trade").off().removeClass("clickableButton"); }

              // for spending a devCard
              if (sum(player.devCards)>0 && isHalved && gamePhase!=="build") { // if the current player has more than 0 dev cards
                $(".cardDev").each(function(i, obj) {
                  if ($(this).html() !== "?") {
                    let whichDevCard = $(this).attr("id"); // var with .each devCard id
                    $(this).addClass("clickableCard"); // make card LOOK clickable
                    $(`#${whichDevCard}`).off(); // pprevent binding of multiple click event listeners
                    $(`#${whichDevCard}`).on('click', function() { // reassign single click event listener
                      changeButton($(this),currentGameRef,currentUserID); // either show selection or de-select
                    });
                  } else { $(this).off().removeClass("clickableCard"); }
                });
              }

              // for ending turn with NEXT button
              if (isHalved && !player.canRoll && !robPend) {
                $(".button-next").addClass("clickableButton"); // make NEXT button LOOK clickable
                $(".button-next").off(); // prevent binding of multiple click event listeners
                $(".button-next").on('click', function() { // make NEXT button clickable
                  changeButton($(this),currentGameRef,currentUserID);
                });
              }
            });
          } else { // if not myTurn
            $(".butt").off().removeClass("clickableButton");
            $(".cardDev").off().removeClass("clickableCard");
            $(".button-quit").on('click', function() { changeButton($(this),currentGameRef,currentUserID); });
          }

          if (player.canBuild) {
            if ((player.cards.brick>=1 && player.cards.lumber>=1) || player.devRoad>0) {
              $(`.pR-${playerRef.id}`).removeClass("noClick").show();
            } else { $(`.pR-${playerRef.id}`).addClass("noClick").off().hide(); }
            if (player.cards.brick>=1 && player.cards.lumber>=1 && player.cards.grain>=1 && player.cards.wool>=1) {
              $(`.pS-${playerRef.id}`).removeClass("noClick").show();
            } else { $(`.pS-${playerRef.id}`).addClass("noClick").off().hide(); }
            if (player.cards.grain>=2 && player.cards.ore>=3) {
              //console.log(player.username,"can build a city");
              $(`.pC-${playerRef.id}`).removeClass("noClick").show();
            } else { $(`.pC-${playerRef.id}`).addClass("noClick").off().hide(); }
          } else { $(".potentialRoad").off().hide(); $(".potentialSett").off().hide(); $(".potentialCity").off().hide(); }
        }
      }
    });
  });
}
function hideTrade(currentGameID,currentUserID) {
  $(".tradeBox").hide();
  $(".resCard-anti").remove();
  $(".resCard").removeClass("noClick");
  db.collection("games").doc(currentGameID).collection("players").doc(currentUserID).get().then(doc => {
    let resetCards = doc.data().cards;
    for (var card in resetCards) {
      $(`#res-${card}`).html(resetCards[card]);
      if (resetCards[card]!==0) {$(`#res-${card}`).removeClass("emptyPile");}
    }
    $(".tradeCard-value").html(0);
    $(".tradeCards-reset").removeClass("reset-active").addClass("reset-inactive");
    $('#tradeType-user').removeClass("tradeType-inactive").addClass("tradeType-active");
    $('#tradeType-bank').removeClass("tradeType-active").addClass("tradeType-inactive");
    $("#tradeBox").find(".userTrade").find("svg").html('<path stroke-width="8" d="M30,75 30,25 M15,40 30,25 45,40 M70,75 70,25 M55,60 70,75 85,60" />');
    $("#tradeBox").find(".userTrade").removeClass("clickableTrade");
  });
}
function checkTrade(currentUserID,currentGameRef) { // every time relevant button is clicked, check if can trade
  // first, load current state of my hand & trade cards into objects
  let myHand = {
    give: {brick:0,lumber:0,grain:0,wool:0,ore:0},
    keep: {brick:0,lumber:0,grain:0,wool:0,ore:0}
  };
  let request = {brick:0,lumber:0,grain:0,wool:0,ore:0};
  for (var type in request) {
    if ($(`#res-${type}`).contents().length==2) {
      myHand.give[type] = parseInt($(`#res-${type}`).contents()[0].innerHTML);
      myHand.keep[type] = parseInt($(`#res-${type}`).contents()[1].data);
    } else {
      myHand.give[type] = 0;
      myHand.keep[type] = parseInt($(`#res-${type}`).html());
    }
    request[type] = parseInt($(`#tradeCard-${type}`).find(".tradeCard-value").html());
  }
  // then, either (1) submit trade offer to db, or (2) check if quantities OK for bank trade
  if ($("#tradeType-user").hasClass("tradeType-active")) {
    // (1) let's submit a user trade
    if (sum(myHand.give)>0 && sum(request)>0) {
      $("#tradeBox").find(".userTrade").addClass("clickableTrade");
      $(".clickableTrade").off();
      $(".clickableTrade").one('click', function() {
        // by uploading trade to db, the trade is sent to the userBoxes
        currentGameRef.collection("players").doc(currentUserID).update({ trade: { isActive: true, partners: [], give: myHand.give, take: request  } }).then(() => {
          hideTrade(currentGameRef.E_.path.segments[1],currentUserID);
          $(".resCard").removeClass("clickableCard");
          $(".button-trade").removeClass("activeButton");
        });
      });
    } else { $(".clickableTrade").off(); $("#tradeBox").find(".userTrade").removeClass("clickableTrade"); }
  } else if ($("#tradeType-bank").hasClass("tradeType-active")) {
    // (2) let's check on bank trade => loop over each res, if hasPort.resType==true, trade res at 2:1 or 3:1 rate, else 4:1
    currentGameRef.collection("players").doc(currentUserID).get().then(doc => {
      let player = doc.data(); let thisUsername = doc.data().username;
      let tradeTokens = {};
      for (var type in request) {
        if (player.hasPort[type]) {        // 2:1 trade on type
          if ((myHand.give[type]%2)==0) { tradeTokens[type] = myHand.give[type]/2; } else { tradeTokens[type] = 0.5; }
        } else if (player.hasPort.three) { // 3:1 trade on type
          if ((myHand.give[type]%3)==0) { tradeTokens[type] = myHand.give[type]/3; } else { tradeTokens[type] = 0.5; }
        } else {                           // 4:1 trade on type
          if ((myHand.give[type]%4)==0) { tradeTokens[type] = myHand.give[type]/4; } else { tradeTokens[type] = 0.5; }
        }
      }
      if (sum(tradeTokens)!==0 && sum(request)==sum(tradeTokens)) {
        $("#tradeBox").find(".userTrade").addClass("clickableTrade"); // make checkmark clickable
        $(".clickableTrade").off();
        $(".clickableTrade").one('click', function() {
          for (var type in request) { myHand.keep[type]+=request[type]; }
          currentGameRef.collection("players").doc(currentUserID).update({cards:myHand.keep}).then(() => {
            hideTrade(currentGameRef.E_.path.segments[1],currentUserID);
            $(".resCard").removeClass("clickableCard");
            $(".button-trade").removeClass("activeButton");
            sendToGameLog(currentGameRef,`${thisUsername} traded with the bank.`);
          });
        });
      } else {
        $(".clickableTrade").off();
        $("#tradeBox").find(".userTrade").removeClass("clickableTrade");
      }
    });
  }
}

// update the settings of a button, to be put into .on('click',handler) functions above
function changeButton(objRef,currentGameRef,currentUserID) {
  if (!(objRef.hasClass("activeButton"))) { // if button/card IS NOT currently ACTIVE
    $("div").removeClass("activeButton");
    $(".resCard").removeClass("clickableCard");
    $(".potentialRoad").removeClass("activeRoad");
    $(".potentialSett").removeClass("activeSett");
    $(".potentialCity").removeClass("activeCity");
    objRef.addClass("activeButton");
    hideTrade(currentGameRef.E_.path.segments[1],currentUserID);
    if (!(objRef.hasClass("button-trade"))) { // don't engage accept button for trade button
      $(".button-check").addClass("clickableButton");
      accept(currentGameRef,currentUserID);
    } else { // only for trade button
      $(".button-check").removeClass("clickableButton");
      $(".tradeBox").show();
    }
  } else { // if button/card IS currently ACTIVE
    $("div").removeClass("activeButton");
    $(".button-check").removeClass("clickableButton");
    if (objRef.hasClass("button-trade")) { // only for trade button
      hideTrade(currentGameRef.E_.path.segments[1],currentUserID);
    }
  }
}
// checks which button is active, takes the action associated with that button
function accept(currentGameRef,currentUserID) {
  if ($(".button-check").hasClass("clickableButton")) {
    $(".button-check").off(); // prevent binding of multiple click event listeners
    $(".button-check").on('click', function() {
      // for Dev Card button
      if ($(".button-dev").hasClass("activeButton")) {
        $(".button-dev").removeClass("activeButton");
        $(".button-check").removeClass("clickableButton");
        currentGameRef.get().then(doc => {
          let currentDevCardDeck = doc.data().devCardDeck;
          if (currentDevCardDeck.length==0) {
            alert("Well I'll be darned, the dev card deck is empty!");
          } else {
            let topCard = currentDevCardDeck.shift(); let cardType;
            if (topCard=="vp") { cardType = 'devVP'; } else { cardType = `devCards.${topCard}`; }
            currentGameRef.collection("players").doc(currentUserID).update({
              [cardType]: firebase.firestore.FieldValue.increment(1),
              'cards.grain': firebase.firestore.FieldValue.increment(-1),
              'cards.wool': firebase.firestore.FieldValue.increment(-1),
              'cards.ore': firebase.firestore.FieldValue.increment(-1)
            }).then(() => {
              currentGameRef.collection("players").doc(currentUserID).get().then(doc2 => {
                let logger = doc.data().gameLog;
                logger.push(`<p>${doc2.data().username} purchased a dev card.</p>`);
                currentGameRef.update({ devCardDeck: currentDevCardDeck, gameLog: logger });
              });
            });
          }
        });
      }
      // for Next button
      if ($(".button-next").hasClass("activeButton")) {
        $(".button-next").removeClass("activeButton");
        $(".button-check").removeClass("clickableButton");
        $(".potentialRobber").removeClass("potentialRobber-clickable");
        currentGameRef.get().then(doc => {
          let gamePhase = doc.data().gameState.phase;
          if (gamePhase=="normal") {
            let normalOrder = doc.data().gameState.order;
            normalOrder.push(normalOrder.shift());
            let logger = doc.data().gameLog; logger.push(`<p>End of turn.</p><p>-</p>`);
            let phaseUpdate = "normal"; if (doc.data().extension) {phaseUpdate = "build";}
            currentGameRef.update({"gameState.phase":phaseUpdate, "gameState.ready":false, "gameState.order":normalOrder, "gameLog":logger});
            currentGameRef.collection("players").doc(currentUserID).update({canBuild: false, canRoll: false, myTurn: false});
            if (!doc.data().extension) {currentGameRef.collection("players").doc(normalOrder[0]).update({canBuild: false, myTurn: true, canRoll: true});}
          } else if (gamePhase=="build") {
            currentGameRef.collection("players").doc(currentUserID).get().then(playerRef => {
              let msg = `<p>${playerRef.data().username} took a build turn.</p>`;
              let logger = doc.data().gameLog; logger.push(msg);
              if (doc.data().gameState.builders.length==1) {logger.push("<p>-</p>");}
              currentGameRef.update({"gameState.builders": firebase.firestore.FieldValue.arrayRemove(currentUserID), "gameLog": logger});
              currentGameRef.collection("players").doc(currentUserID).update({canBuild: false, canRoll: false, myTurn: false});
            });
          }
        });
      }
      // for Quit button
      if ($(".button-quit").hasClass("activeButton")) {
        $(".button-quit").removeClass("activeButton");
        $(".button-check").removeClass("clickableButton");
        let msg = "Are you sure you want to leave game? This cannot be undone.";
        if (confirm(msg)) {
          currentGameRef.update({ready: false}).then(() => {
            db.collection("users").doc(currentUserID).update({inGame: false}).then(() => {
              currentGameRef.delete().then(() => {location.reload();});
            });
          });
        }
        else {console.log("close call");}
      }

      // for Knight dev card
      if ($(".kCard").hasClass("activeButton")) {
        currentGameRef.collection("players").doc(currentUserID).update({
          "devCards.k": firebase.firestore.FieldValue.increment(-1),
          "army": firebase.firestore.FieldValue.increment(1),
          "canBuild": false
        }).then(() => {sendToGameLog(currentGameRef,`A knight card was played.`);});
        $(".potentialRobber").addClass("potentialRobber-clickable"); // allow for robber placement on all hex faces
        $(".kCard").removeClass("activeButton");
        $(".button-check").removeClass("clickableButton");
      }
      // for RoadBuilding dev card
      if ($(".rCard").hasClass("activeButton")) {
        $(".rCard").removeClass("activeButton");
        $(".button-check").removeClass("clickableButton");
        currentGameRef.collection("players").doc(currentUserID).update({"devCards.r":firebase.firestore.FieldValue.increment(-1),"devRoad":1}).then(() => {
          $(`.pR-${currentUserID}`).show().addClass("roadBuilding1");
          sendToGameLog(currentGameRef,`A road building card was played.`);
        });
      }
      // for YearOfPlenty dev card
      if ($(".yCard").hasClass("activeButton")) {
        $(".yCard").removeClass("activeButton");
        $(".button-check").removeClass("clickableButton");
        $(".resCard").each(function(i) {
          let eachRes = $(this).attr("id").substr(4);
          $(this).addClass(`${eachRes}Bg ${eachRes}Border yesClick`);
        });
        $(".cardBox").prepend('<div class="instructionalText">SELECT TWO:</div>');
        let clickCount = 0; let yop = [];
        $(".yesClick").on('click', function() {
          clickCount+=1;
          if (clickCount==2) {
            yop.push($(this).attr("id").substr(4));
            if (yop[0]==yop[1]) {
              let query = `cards.${yop[0]}`;
              currentGameRef.collection("players").doc(currentUserID).update({
                [query]: firebase.firestore.FieldValue.increment(2),
                "devCards.y": firebase.firestore.FieldValue.increment(-1)
              }).then(() => { sendToGameLog(currentGameRef,`A year of plenty card was played.`); });
            } else {
              let query1 = `cards.${yop[0]}`; let query2 = `cards.${yop[1]}`;
              currentGameRef.collection("players").doc(currentUserID).update({
                [query1]: firebase.firestore.FieldValue.increment(1),
                [query2]: firebase.firestore.FieldValue.increment(1),
                "devCards.y": firebase.firestore.FieldValue.increment(-1)
              }).then(() => { sendToGameLog(currentGameRef,`A year of plenty card was played.`); });
            }
            $(".instructionalText").remove();
            $(".yesClick").off();
            $(".resCard").each(function(i) { // remove solid card color
              let eachRes = $(this).attr("id").substr(4);
              $(this).removeClass(`${eachRes}Bg ${eachRes}Border yesClick`);
            });
          } else {
            yop.push($(this).attr("id").substr(4));
          }
        });
      }
      // for Monopoly dev card
      if ($(".mCard").hasClass("activeButton")) {
        $(".mCard").removeClass("activeButton");
        $(".button-check").removeClass("clickableButton");
        $(".resCard").each(function(i) {
          let eachRes = $(this).attr("id").substr(4);
          $(this).addClass(`${eachRes}Bg ${eachRes}Border yesClick`);
        });
        $(".cardBox").prepend('<div class="instructionalText">SELECT RESOURCE TYPE:</div>');
        $(".yesClick").one('click', function() {
          let resType = $(this).attr("id").substr(4);
          let query = `cards.${resType}`;
          currentGameRef.collection("players").get().then(querySnapshot => {
            let total = 0;
            querySnapshot.forEach(thisPlayerRef => {
              if (thisPlayerRef.id !== currentUserID) {
                let oppCards = thisPlayerRef.data().cards;
                let oID = thisPlayerRef.id;
                total += oppCards[resType];
                currentGameRef.collection("players").doc(oID).update({ [query]: 0 });
              }
            });
            let msg; if (total==0) {msg=`There was no ${resType} to steal!`} else {msg=`You monopolized ${total} ${resType}.`}
            currentGameRef.collection("players").doc(currentUserID).update({
              [query]: firebase.firestore.FieldValue.increment(total),
              "devCards.m": firebase.firestore.FieldValue.increment(-1)
            }).then(() => { sendToGameLog(currentGameRef,`A monopoly card was played.`); });
          });
          $(".instructionalText").remove();
          $(".yesClick").off();
          $(".resCard").each(function(i) { // remove solid card color
            let eachRes = $(this).attr("id").substr(4);
            $(this).removeClass(`${eachRes}Bg ${eachRes}Border yesClick`);
          });
        });
      }

      // for losing half of >7 cards
      if ($(".resCard").hasClass("clickableCard")) {
        $(".resCard").removeClass("clickableCard");
        $(".button-check").removeClass("clickableButton");
        $(`#userBox-${currentUserID}`).find(".userInfo").find(".infoCol").find(".userRes").find(".userResTot").removeClass("flashingNumber");
        let newCards = {brick:0,lumber:0,grain:0,wool:0,ore:0};
        let discards = {brick:0,lumber:0,grain:0,wool:0,ore:0};
        for (var type in newCards) {
          if ($(`#res-${type}`).contents().length==2) {
            newCards[type] = parseInt($(`#res-${type}`).contents()[1].data);
            discards[type] = parseInt($(`#res-${type}`).contents()[0].innerHTML);
          } else {
            newCards[type] = parseInt($(`#res-${type}`).html());
          }
        }
        currentGameRef.update({mustDiscardHalf:firebase.firestore.FieldValue.arrayRemove(currentUserID)}).then(() => {
          currentGameRef.get().then(gameRef => {
            if (gameRef.data().mustDiscardHalf==0) {currentGameRef.update({robberPending:true});}
            if (gameRef.data().mustDiscardHalf==0 && gameRef.data().gameState.order[0]==currentUserID) {
              $(".potentialRobber").addClass("potentialRobber-clickable");
              $(".genAlert").html("Move the robber.").slideDown().delay(2000).slideUp();
            }
          })
        });
        currentGameRef.collection("players").doc(currentUserID).update({cards:newCards}).then(() => {
          currentGameRef.collection("players").doc(currentUserID).get().then(doc => {
            sendToGameLog(currentGameRef,`${doc.data().username} discarded ${sum(discards)} cards.`);
          });
        });
      }
    });
  } else { $(".button-check").off(); }
}
function acceptBuild(siteCoords,e,currentGameID,currentUserID) {
  let currentGameRef = db.collection("games").doc(currentGameID);
  if ($(".button-check").hasClass("clickableButton")) {
    $(".button-check").off(); // prevent binding of multiple click event listeners
    $(".button-check").on('click',function() {
      // for building a road
      if ($(e).hasClass("activeRoad")) {
        let dontChargeMe = false;
        if ($(e).hasClass("roadBuilding1") || $(e).hasClass("roadBuilding2")) {dontChargeMe=true;}
        $(e).removeClass("activeRoad");
        $(".button-check").removeClass("clickableButton");
        let devRoad = 0;
        if ($(e).hasClass("roadBuilding1")) {devRoad=2;}
        else if ($(e).hasClass("roadBuilding2")) {devRoad=0;}
        // get and update game-level data
        currentGameRef.get().then(doc => {
          let originalBoard = doc.data().board;
          let edgeArray = doc.data().board.edges;
          let edge = edgeArray.filter(obj => {
            return ((obj.screen.u1 == siteCoords.x1) && (obj.screen.v1 == siteCoords.y1) && (obj.screen.u2 == siteCoords.x2) && (obj.screen.v2 == siteCoords.y2))
          })[0];
          let isCorrectCoord = (obj) => ((obj.screen.u1 == siteCoords.x1) && (obj.screen.v1 == siteCoords.y1) && (obj.screen.u2 == siteCoords.x2) && (obj.screen.v2 == siteCoords.y2));
          let edgeIndex = edgeArray.findIndex(isCorrectCoord); // uses above line's function to collect site's index in the edgeArray
          edge.road = currentUserID; // update road name to the current settler's uid
          edgeArray[edgeIndex] = edge; // put that edge back in the original edge array
          originalBoard.edges = edgeArray; // put that edge array back into the original board
          // if it's the initial build phase, update board and turn, else just update board
          if (doc.data().gameState.phase=="initial") {
            let turnTot = doc.data().turns;
            let order = doc.data().gameState.order;
            let changePhase = "initial";
            let canRoll = false;
            currentGameRef.collection("players").doc(order[0]).update({myTurn: false});
            if (turnTot==(order.length-1)) { order.push(order.shift()); order.reverse(); }
            else if (turnTot==(order.length*2-1)) { order=doc.data().players; changePhase="normal"; canRoll=true; }
            else { order.push(order.shift()); }
            currentGameRef.collection("players").doc(order[0]).update({myTurn: true, canRoll: canRoll});
            currentGameRef.update({ "board": originalBoard, "gameState.phase": changePhase, "gameState.order": order, "turns": firebase.firestore.FieldValue.increment(1) });
          } else {
            currentGameRef.collection("players").doc(currentUserID).update({ "devRoad": devRoad }).then(() => {
              currentGameRef.update({ board: originalBoard, turns: firebase.firestore.FieldValue.increment(1) }).then(() => {
                // get user-level data for username in gameLog
                currentGameRef.collection("players").doc(currentUserID).get().then(doc => {
                  if (!dontChargeMe) {
                    currentGameRef.collection("players").doc(currentUserID).update({
                      "cards.brick": firebase.firestore.FieldValue.increment(-1),
                      "cards.lumber": firebase.firestore.FieldValue.increment(-1)
                    }).then(sendToGameLog(currentGameRef,`${doc.data().username} built a road.`));
                  } else { sendToGameLog(currentGameRef,`${doc.data().username} built a road.`); }
                });
              });
            });
          }
        });
        $(`.pR-${currentUserID}`).removeClass("roadBuilding1");
      }
      // for building a settlement
      if ($(e).hasClass("activeSett")) {
        $(e).removeClass("activeSett");
        $(".button-check").removeClass("clickableButton");
        // get and update game-level data
        currentGameRef.get().then(doc => {
          let originalBoard = doc.data().board;
          let vertexArray = doc.data().board.vertices;
          let vertex = vertexArray.filter(obj => {
            return ((obj.screen.u == siteCoords.x) && (obj.screen.v == siteCoords.y))
          })[0];
          let isCorrectCoord = (obj) => ((obj.screen.u == siteCoords.x) && (obj.screen.v == siteCoords.y));
          let vertexIndex = vertexArray.findIndex(isCorrectCoord); // uses above line's function to collect site's index in the vertexArray
          vertex.settlement.settler = currentUserID; // update settler to the current settler's uid
          vertex.settlement.type = "settlement"; // update type to the current settler's uid
          vertexArray[vertexIndex] = vertex; // put that vertex back in the original vertexArray
          if (vertex.settlement.port!=="") { let query=`hasPort.${vertex.settlement.port}`; currentGameRef.collection("players").doc(currentUserID).update({[query]:true}); } // update port status
          let adjVertices = getAdjacent(vertex, vertexArray);
          let adjIndices = []; // find indices to adjVertices in the vertexArray
          adjVertices.forEach((adjVertex, i) => { adjIndices.push(vertexArray.findIndex((obj) => ((obj.screen.u == adjVertex.screen.u) && (obj.screen.v == adjVertex.screen.v)))); });
          adjVertices.forEach((adjVertex, i) => { adjVertex.settlement.settler = null; adjVertex.settlement.type = null; }); // set values of three adjacent vertices =null
          adjVertices.forEach((adjVertex, i) => { let adjIndex=adjIndices[i]; vertexArray[adjIndex] = adjVertex; });
          originalBoard.vertices = vertexArray; // put that vertex array back into the original board
          currentGameRef.update({ board: originalBoard });
          // use game data's gameState to update user-level data
          if (doc.data().gameState.phase=="initial") {
            currentGameRef.collection("players").doc(currentUserID).update({ settlements: firebase.firestore.FieldValue.arrayUnion(vertex) }).then(() => {
              currentGameRef.collection("players").doc(currentUserID).get().then(doc2 => {
                if (doc2.data().settlements.length==2) {
                  let gameFs = doc.data().board.faces;
                  let touches = getTouches(vertex,gameFs);
                  let add = {brick:0,lumber:0,grain:0,wool:0,ore:0}; let i = 0;
                  touches.forEach(touch => { add[touch.terrain.resource] += 1; });
                  for (let res in add) {
                    let query = `cards.${res}`;
                    if (add[res]>0) { currentGameRef.collection("players").doc(currentUserID).update({ [query]: firebase.firestore.FieldValue.increment(add[res]) }); }
                  }
                }
              });
            });
          } else {
            currentGameRef.collection("players").doc(currentUserID).update({
              settlements: firebase.firestore.FieldValue.arrayUnion(vertex),
              "cards.brick": firebase.firestore.FieldValue.increment(-1),
              "cards.lumber": firebase.firestore.FieldValue.increment(-1),
              "cards.grain": firebase.firestore.FieldValue.increment(-1),
              "cards.wool": firebase.firestore.FieldValue.increment(-1)
            }).then(() => {
              currentGameRef.collection("players").doc(currentUserID).get().then(doc => {
                sendToGameLog(currentGameRef,`${doc.data().username} built a settlement.`);
              });
            });
          }
        });
      }
      // for building a city
      if ($(e).hasClass("activeCity")) {
        $(e).removeClass("activeCity");
        $(".button-check").removeClass("clickableButton");
        // get and update game-level data
        currentGameRef.get().then(doc => {
          let originalBoard = doc.data().board;
          let vertexArray = doc.data().board.vertices;
          let vertex = vertexArray.filter(obj => {
            return ((obj.screen.u == siteCoords.x) && (obj.screen.v == siteCoords.y))
          })[0];
          let isCorrectCoord = (obj) => ((obj.screen.u == siteCoords.x) && (obj.screen.v == siteCoords.y));
          let vertexIndex = vertexArray.findIndex(isCorrectCoord); // uses above line's function to collect site's index in the vertexArray
          vertex.settlement.type = "city"; // update type to the current settler's uid
          vertexArray[vertexIndex] = vertex; // put that vertex back in the original vertexArray
          originalBoard.vertices = vertexArray; // put that vertex array back into the original board
          currentGameRef.update({ board: originalBoard });
        });
        // get and update user-level data
        currentGameRef.collection("players").doc(currentUserID).get().then(doc => {
          let originalCards = doc.data().cards;
          originalCards.grain -= 2; originalCards.ore -= 3;
          currentGameRef.collection("players").doc(currentUserID).update({cards:originalCards}).then(() => {
            sendToGameLog(currentGameRef,`${doc.data().username} built a city.`);
          });
        });
      }
      // for moving the robber
      if ($(e).hasClass("potentialRobber-clicked")) {
        $(".potentialRobber").removeClass("potentialRobber-clickable");
        $(e).removeClass("potentialRobber-clicked");
        $(".button-check").removeClass("clickableButton");
        // Set face.blocked at coord to true
        currentGameRef.get().then(doc => {
          let originalBoard = doc.data().board;
          let faceArray = doc.data().board.faces;
          // below 10 lines pick up, move, and place the robber
          faceArray.forEach((faceReset, i) => { faceReset.blocked = false; }); // Remove the robber from it's current location
          let face = faceArray.filter(obj => {
            return ((obj.screen.q == siteCoords.x) && (obj.screen.r == siteCoords.y))
          })[0];
          let isCorrectCoord = (obj) => ((obj.screen.q == siteCoords.x) && (obj.screen.r == siteCoords.y));
          let faceIndex = faceArray.findIndex(isCorrectCoord); // uses above line's function to collect site's index in the faceArray
          face.blocked = true; // update blocked to true at site
          faceArray[faceIndex] = face; // put that face back in the original faceArray
          originalBoard.faces = faceArray; // put that face array back into the original board
          currentGameRef.update({ board: originalBoard, robberPending: false }); // put the original board back into the db
          currentGameRef.collection("players").doc(currentUserID).update({ canBuild: true }); // allow currentPlayer to continue turn
          $(".dice").removeClass("activeDice"); // stop dice flashing
          // if robbed hex is settled, steal card from opponent
          let gameVs = doc.data().board.vertices;
          corners = getCorners(face, gameVs);
          let stealFrom = []; // fill with settlers on corners
          corners.forEach((corner, i) => {
            // if settler at corner is not: (1) empty; (2) null; or (3) already in the array, add to stealFrom array
            if (corner.settlement.settler!=="" && corner.settlement.settler!==null && stealFrom.indexOf(corner.settlement.settler)==-1) {
              stealFrom.push(corner.settlement.settler);
            }
          });
          function stealCardFrom(robbedUserID) {
            $(".userIcon").removeClass("clickableUserIcon").off();
            currentGameRef.collection("players").doc(robbedUserID).get().then(doc => {
              let robbedUsername = doc.data().username;
              let cardsToRobObj = doc.data().cards;
              let cardsToRobArr = [];
              for (let cardKey in cardsToRobObj) {
                let cardVal = cardsToRobObj[cardKey];
                if (cardVal > 0) { for (let i=0; i<cardVal; i++) { cardsToRobArr.push(cardKey); } }
              }
              if (cardsToRobArr.length > 0) {
                // randomly remove card from opponent's hand and add to own hand
                let stolenCard = cardsToRobArr[Math.floor(Math.random()*cardsToRobArr.length)];
                console.log(`you snuck into the stockhouses of ${robbedUsername} in the dead of night and stole...a single ${stolenCard}`);
                cardsToRobObj[stolenCard] -= 1;
                currentGameRef.collection("players").doc(robbedUserID).update({ cards: cardsToRobObj });
                currentGameRef.collection("players").doc(currentUserID).get().then(doc => {
                  let myCards = doc.data().cards;
                  myCards[stolenCard] += 1;
                  currentGameRef.collection("players").doc(currentUserID).update({ cards: myCards }).then(() => {
                    sendToGameLog(currentGameRef,`${doc.data().username} stole ${stolenCard} from ${robbedUsername}.`);
                  });
                });
              } else { // robbed settler has no cards
                console.log(`you charged ${robbedUsername}\'s stockhouses, torches ablaze, but there were no resources to steal. good going, attila.`)
              }
            });
          }
          if (stealFrom.length>1) { // if there are multiple people to steal from, present option
            for (let i=0; i<stealFrom.length; i++) {
              $(`#userBox-${stealFrom[i]}.userBox`).find(".userIcon").addClass("clickableUserIcon");
              $(`#userBox-${stealFrom[i]}.userBox`).find(".userIcon").one("click", function() {
                let robbedUserID = $(this).parent().attr("id").substr(8);
                stealCardFrom(robbedUserID);
              });
            }
          } else if (stealFrom.length==1) { // only 1 person to steal from, so rob that user
            let robbedUserID = stealFrom[0];
            stealCardFrom(robbedUserID);
          } else {
            console.log("no one to steal from here, dawg");
          }
        });
      }
    });
  } else { $(".button-check").off(); }
}
