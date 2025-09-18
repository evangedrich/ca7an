// THIS FILE CONTAINS JS THAT SETS UP THE UI VISUALLY

//listen for login/logout state
auth.onAuthStateChanged(function(user) {
  if (user) {
    // User is signed in.
    const currentUserID = auth.currentUser.uid; // CHANGE: = "player1";
    db.collection("games").where("players", "array-contains", currentUserID).get().then((querySnapshot) => {
      if (querySnapshot.size > 0) {
        // set active game
        let activeSnap;
        querySnapshot.forEach(result => {
          if (result.data().ready==true) { activeSnap=result; }
          else { alert("This game is no longer active. You will now be redirected to ca7an.evangedrich.com."); window.location.href = "."; }
        });
        const currentGameID = activeSnap.id;
        const currentGameRef = db.collection("games").doc(currentGameID); // this variable will be set based on who it is viewing the screen!
        const allPlayerIDs = activeSnap.data().players; // get from current game data
        // one-time queries for DOM generation
        writeBoardTiles(currentUserID,currentGameRef);
        placeTokens(currentUserID,currentGameRef);
        createUserBox(currentUserID,currentGameRef);
        resizeElements(currentUserID,currentGameRef);
        zoomBoard();
        dragElement(document.getElementById("board"));
        // get realtime player data and run the functions that require such data
        currentGameRef.onSnapshot(doc => {
          updateDice(doc,currentUserID,currentGameRef);    //
          updateGameLog(doc,currentUserID,currentGameRef); //
          updateChat(doc,currentUserID,currentGameRef);    //
          updatePieces(doc,currentUserID,currentGameRef);  // writes pieces to board based on current state
          countPieces(doc,currentUserID,currentGameRef);   // counts roads, setts & cities to set state
          buildPhase(doc,currentUserID,currentGameRef);    //
          //playMusic(doc,currentUserID,currentGameRef);     // generate audio from current board data
          checkQuit(doc,currentUserID,currentGameRef);     // if game ready has been changed to false, escape from game
        });
        currentGameRef.collection("players").onSnapshot(snapshot => {
          updateUserBox(snapshot.docs,currentUserID,currentGameRef);   //
          updateHand(snapshot.docs,currentUserID,currentGameRef);      //
          buttonFunctions(snapshot.docs,currentUserID,currentGameRef); //
          //checkAudio(snapshot.docs,currentUserID,currentGameRef);      //
          checkEnd(snapshot.docs,currentUserID,currentGameRef);        // determine if any player has equivalent of 10 VP
        });
      } else { alert("This game is no longer active. You will now be redirected to ca7an.evangedrich.com."); window.location.href = "."; }
    });
  } else {
    // No user is signed in.
    alert("You must be logged in and party to an active game to view this page. You will now be redirected to ca7an.evangedrich.com.");
    window.location.href = ".";
  }
});




// an object sum function, in lieu of using a custom object
function sum(obj) {
  var sum = 0;
  for (var el in obj) {
    if (obj.hasOwnProperty(el)) {
      sum += parseFloat(obj[el]);
    }
  }
  return sum;
}


// fill dice SVGs at top of page with appropriate dot pattern
const updateDice = (gameRef,currentUserID,currentGameRef) => {
  const dice = gameRef.data().dice;
  const roller = gameRef.data().gameState.order[0];
  for (var die in dice) {
    if (dice[die] == 1) {
      $(`#die${die} svg`).html(`<circle cx="50" cy="50" r="8" fill="white"/>`);
    } else if (dice[die] == 2) {
      $(`#die${die} svg`).html(`<circle cx="25" cy="75" r="8" fill="white"/><circle cx="75" cy="25" r="8" fill="white"/>`);
    } else if (dice[die] == 3) {
      $(`#die${die} svg`).html(`
        <circle cx="25" cy="75" r="8" fill="white"/><circle cx="50" cy="50" r="8" fill="white"/><circle cx="75" cy="25" r="8" fill="white"/>`);
    } else if (dice[die] == 4) {
      $(`#die${die} svg`).html(`<circle cx="25" cy="25" r="8" fill="white"/><circle cx="75" cy="75" r="8" fill="white"/>
      <circle cx="25" cy="75" r="8" fill="white"/><circle cx="75" cy="25" r="8" fill="white"/>`);
    } else if (dice[die] == 5) {
      $(`#die${die} svg`).html(`<circle cx="25" cy="25" r="8" fill="white"/><circle cx="75" cy="75" r="8" fill="white"/>
      <circle cx="25" cy="75" r="8" fill="white"/><circle cx="75" cy="25" r="8" fill="white"/><circle cx="50" cy="50" r="8" fill="white"/>`);
    } else if (dice[die] == 6) {
      $(`#die${die} svg`).html(`
        <circle cx="25" cy="25" r="8" fill="white"/><circle cx="25" cy="50" r="8" fill="white"/><circle cx="25" cy="75" r="8" fill="white"/>
        <circle cx="75" cy="25" r="8" fill="white"/><circle cx="75" cy="50" r="8" fill="white"/><circle cx="75" cy="75" r="8" fill="white"/>`);
    }
  }
  let robberPending = gameRef.data().robberPending;
  if (robberPending) {$(".dice").addClass("activeDice");} else {$(".dice").removeClass("activeDice");}
  if (robberPending && roller==currentUserID) {$(".potentialRobber").addClass("potentialRobber-clickable");}
  let mustDiscardHalf = gameRef.data().mustDiscardHalf;
  if (mustDiscardHalf.length>0) {
    $(".userResTot").removeClass("flashingNumber");
    mustDiscardHalf.forEach(mustDiscard => {
      $(`#userBox-${mustDiscard}`).find(".userInfo").find(".infoCol").find(".userRes").find(".userResTot").addClass("flashingNumber");
      if (mustDiscard == currentUserID) {
        $(".resCard").addClass("clickableCard");
        currentGameRef.collection("players").doc(currentUserID).get().then(doc => {
          let myCards = doc.data().cards;
          let keepCards = {brick:myCards.brick,lumber:myCards.lumber,grain:myCards.grain,wool:myCards.wool,ore:myCards.ore};
          let loseCards = {brick:0,lumber:0,grain:0,wool:0,ore:0};
          let mustLose = Math.floor(sum(myCards)/2);
          /*if ($(".genAlert").html()!=`Discard ${mustLose} cards by clicking on resource cards.`) {
            $(".genAlert").html(`Discard ${mustLose} cards by clicking on resource cards.`).slideDown().delay(2000).slideUp();
          } else {console.log("repeated alert");}*/
          //if (roller==currentUserID) {$(".alert").html(`Discard ${mustLose} cards by clicking on resource cards.`).delay(3000).slideToggle().delay(2000).slideToggle();}
          //else {$(".alert").html(`Discard ${mustLose} cards by clicking on resource cards.`).slideToggle().delay(2000).slideToggle();}
          $(".resCard").off(); // prevent binding of multiple click event listeners
          $(".resCard").on('click', function(e) {
            e.stopPropagation();
            let clickedRes = $(this).attr("id").substr(4);
            if ($(this).hasClass("clickableCard") && loseCards[clickedRes]<myCards[clickedRes]) {
              loseCards[clickedRes]+=1;
              keepCards[clickedRes]-=1;
              $(this).html(`<div class="resCard-anti ${clickedRes}Border">${loseCards[clickedRes]}</div>${keepCards[clickedRes]}`);
              if (loseCards[clickedRes]>0) {$(`#res-${clickedRes}`).find(".resCard-anti").show();}
              if (loseCards[clickedRes]==myCards[clickedRes]) { $(`#res-${clickedRes}`).addClass("emptyPile noClick"); }
              if (sum(loseCards)==mustLose) { $(".button-check").addClass("clickableButton"); accept(currentGameRef,currentUserID); } else { $(".button-check").removeClass("clickableButton"); }
            }
          });
          $(".resCard").on('click', ".resCard-anti", function(e) {
            e.stopPropagation();
            let clickedRes = $(this).parent().attr("id").substr(4);
            loseCards[clickedRes]-=1;
            keepCards[clickedRes]+=1;
            $(this).parent().html(`<div class="resCard-anti">${loseCards[clickedRes]}</div>${keepCards[clickedRes]}`);
            if (loseCards[clickedRes]>0) {$(`#res-${clickedRes}`).find(".resCard-anti").show();}
            if (loseCards[clickedRes]<myCards[clickedRes]) { $(`#res-${clickedRes}`).removeClass("emptyPile noClick"); }
            if (sum(loseCards)==mustLose) { $(".button-check").addClass("clickableButton"); accept(currentGameRef,currentUserID); } else { $(".button-check").removeClass("clickableButton"); }
          });
        });
      }
    });
  } else {$(".userResTot").removeClass("flashingNumber");}
}


// build and update game log
const updateGameLog = (gameRef,currentUserID,currentGameRef) => {
  const gameLog = gameRef.data().gameLog;
  $("#gameLog").html("");
  for (let i=0; i<gameLog.length; i++) {
    $("#gameLog").append(gameLog[i]);
  }
  document.getElementById("gameLog").scrollTop = document.getElementById("gameLog").scrollHeight;
}
function toggleGameLog() { // show game log on button click
  $("#gameLog").slideToggle().toggleClass("openWindow");
  if ($("#gameLog").hasClass("openWindow")) { document.getElementById("gameLog").scrollTop = document.getElementById("gameLog").scrollHeight; }
}
const sendToGameLog = (currentGameRef,msg) => {
  currentGameRef.get().then(game => {
    let logger = game.data().gameLog;
    logger.push('<p>'+msg+'</p>');
    currentGameRef.update({gameLog:logger});
  });
}


// build and update chat
const updateChat = (gameRef,currentUserID,currentGameRef) => {
  const chat = gameRef.data().chat;
  $("#chatWrapper").html("");
  for (var msg in chat) {
    $("#chatWrapper").append(chat[msg]);
  }
  document.getElementById("chat").scrollTop = document.getElementById("chat").scrollHeight;
  currentGameRef.collection("players").doc(currentUserID).get().then(doc => {
    sendChat(doc.data().username, doc.data().color,currentGameRef);
  });
  // show newMsg dot if closed and new msg comes in
  let msgTot = chat.length;
  if ($("#chat").hasClass("openWindow")) {
    $("#msgCounter").html(msgTot);
  }
  let msgRead = parseInt($("#msgCounter").html());
  if (msgRead < msgTot) {$("#newMsg").show();}
}
function toggleChat() { // show chat on button click
  $("#chat").slideToggle().toggleClass("openWindow");
  if ($("#chat").hasClass("openWindow")) { document.getElementById("chat").scrollTop = document.getElementById("chat").scrollHeight; $("#newMsg").hide(); }
}
const sendChat = (username, color, currentGameRef) => { // send message to chat on enter key press
  $("#chat input").off();
  $("#chat input").on('keypress', function (e) {
    var keycode = e.charCode || e.keyCode;
    if (keycode  == 13) { //Enter key's keycode
      //console.log($("#chatWrapper p").last());
      var msg = $("#chat input")[0].value;
      var formattedMsg = `<p class="msg-${username}"><b class="msg-sender" style="color:${color};">${username}</b><br>${msg}</p>`;
      if ($("#chatWrapper p").last().hasClass(`msg-${username}`)) { formattedMsg = `<p class="msg-${username}" style="margin-top:-7px;">${msg}</p>`; }
      currentGameRef.update({chat: firebase.firestore.FieldValue.arrayUnion(formattedMsg)});
      $("#chat input")[0].value = "";
      return false;
    }
  });
}

// set up user boxes for all players in game, visible to all players in game
function createUserBox(currentUserID,currentGameRef) {
  currentGameRef.collection("players").get().then(players => {
    let myData;
    players.forEach(playerRef => {
      if (playerRef.id==currentUserID) { myData = playerRef.data() }
    })
    players.forEach((playerRef, i) => {
      const player = playerRef.data();

      let devVP = ""; // string to fill with +1 if player has any dev card VPs
      if (currentUserID == playerRef.id) { // only show to the player who has the sneaky VPs
        if (player.devVP > 0) { devVP = "+"+player.devVP; }
      }

      let tooManyCards = ''; // string to fill with red styling if player has >7 cards
      if (sum(player.cards) > 7) { tooManyCards = 'style="color:tomato;"' }

      let hasLongRoad = 0; // integer to be filled with 2 if longestRoad=true
      let styleLR = "light"; // format bold if longestRoad=true
      if (player.longestRoad) {hasLongRoad=2; styleLR = "bold";}

      let hasLargeArmy = 0; // integer to be filled with 2 if largestArmy=true
      let styleLA = "light"; // format bold if largestArmy=true
      if (player.largestArmy) {hasLargeArmy=2; styleLA = "bold";}

      let activeTrade = "";
      if (player.trade.isActive) { activeTrade = "activeTrade"; }

      let tradeIcon = '<path stroke-width="8" d="M30,75 30,25 M15,40 30,25 45,40 M70,75 70,25 M55,60 70,75 85,60" />';
      let tradeIconAccept = "";
      if (myData.trade.isActive && myData.trade.partners.length>0) {
        myData.trade.partners.forEach(partner => {
          if (playerRef.id==partner) { tradeIcon = '<path stroke-width="8" d="M25,50 45,70 75,30" />'; tradeIconAccept = "miniClickable"}
        });
      }

      $(".usersContainer").append(`
        <div class="userBox" id="userBox-${playerRef.id}">
          <div class="userName">${player.username}</div>
          <div class="userTrade ${activeTrade} ${tradeIconAccept}">
            <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
              ${tradeIcon}
            </svg>
          </div>
          <div class="tradeOffer"></div>
          <div class="userIcon" style="background-color:${player.color}">
            <span class="userVP">${player.vp+hasLongRoad+hasLargeArmy}</span><sup class="userVPdev">${devVP}</sup>
          </div>
          <div class="userInfo">
            <div class="infoCol">
              <div class="userRes">
                <div class="userInfoCard"></div>
                &nbsp;<span class="userResTot" ${tooManyCards}>${sum(player.cards)}</span>
              </div>
              <div class="userDev">
                <div class="userInfoCard">?</div>
                &nbsp;<span class="userDevTot">${sum(player.devCards)+player.devVP}</span>
              </div>
            </div>
            <div class="infoCol">
              <div class="userRds"><span style="font-weight:${styleLR}">R</span>&nbsp;${player.road}</div>
              <div class="userKni"><span style="font-weight:${styleLA}">K</span>&nbsp;${player.army}</div>
            </div>
          </div>
        </div>
      `);
    });
    // the remainder sets up the tradeBox below the userBoxes
    let cardDivs = "";
    let cardType = ["brick","lumber","grain","wool","ore"];
    for (let i=0; i<cardType.length; i++) {
      let oneDiv = `
        <div class="tradeCards" id="tradeCard-${cardType[i]}">
          <div class="tradeCard-plus ${cardType[i]}Font">+</div>
          <div class="tradeCard-value ${cardType[i]}Border">0</div>
          <div class="tradeCard-minus ${cardType[i]}Font">&ndash;</div>
        </div>
      `; cardDivs=cardDivs+oneDiv;
    }
    $(".usersContainer").append(`
      <div id="tradeBox" class="tradeBox">
        <div class="tradeTitle"><span id="tradeType-user" class="tradeType-option tradeType-active">USER</span> / <span id="tradeType-bank" class="tradeType-option tradeType-inactive">BANK</span></div>
        <div class="userTrade">
          <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
            <path stroke-width="8" d="M30,75 30,25 M15,40 30,25 45,40 M70,75 70,25 M55,60 70,75 85,60" />
          </svg>
        </div>
        <div class="tradeCardContainer">
          ${cardDivs}
          <div class="tradeCards-reset reset-inactive">
            <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
              <circle stroke-width="8" stroke-dasharray="80 30" stroke-dashoffset="" cx="50" cy="50" r="30" />
              <path stroke-width="8" d="M25,26 23,42 38,35 Z" />
            </svg>
          </div>
        </div>
      </div>
    `);
    // clicks in the tradeBox
    $('.tradeType-option').on('click', function() {
      $('.tradeType-option').removeClass("tradeType-active").addClass("tradeType-inactive");
      $(this).addClass("tradeType-active").removeClass("tradeType-inactive");
      if ($(this).attr('id')=="tradeType-bank") {$("#tradeBox").find(".userTrade").find("svg").html('<path stroke-width="8" d="M25,50 45,70 75,30" />');}
      else {$("#tradeBox").find(".userTrade").find("svg").html('<path stroke-width="8" d="M30,75 30,25 M15,40 30,25 45,40 M70,75 70,25 M55,60 70,75 85,60" />');}
      checkTrade(currentUserID,currentGameRef);
    });
    $('.tradeCard-plus').on('click', function() {
      let clickedID = $(this).parent().attr("id");
      let currentValue = parseInt($(`#${clickedID}`).find(".tradeCard-value").html());
      $(`#${clickedID}`).find(".tradeCard-value").html(currentValue+1);
      $(".tradeCards-reset").removeClass("reset-inactive").addClass("reset-active");
      checkTrade(currentUserID,currentGameRef);
    });
    $('.tradeCard-minus').on('click', function() {
      let clickedID = $(this).parent().attr("id");
      let currentValue = parseInt($(`#${clickedID}`).find(".tradeCard-value").html());
      if (currentValue>0) {$(`#${clickedID}`).find(".tradeCard-value").html(currentValue-1);
      $(".tradeCards-reset").removeClass("reset-inactive").addClass("reset-active");}
      checkTrade(currentUserID,currentGameRef);
    });
    $('.tradeCards-reset').on('click', function() {
      $(".tradeCard-value").html(0);
      $(".tradeCards-reset").removeClass("reset-active").addClass("reset-inactive");
    });

    $(".userTrade").on({mouseenter: function(){ // show cancellation option on mouseenter
      if ($(this).hasClass("activeTrade") && $(this).parent().attr("id").substr(8)==currentUserID) {
        $(`#userBox-${currentUserID}`).find(".userTrade").find("svg").html('<path stroke-width="8" d="M25,25 75,75 M75,25 25,75" />'); // show X
      }
    }, mouseleave: function() { // revert to trade arrows svg on mouseleave
      if ($(this).hasClass("activeTrade") && $(this).parent().attr("id").substr(8)==currentUserID) {
        $(`#userBox-${currentUserID}`).find(".userTrade").find("svg").html('<path stroke-width="8" d="M30,75 30,25 M15,40 30,25 45,40 M70,75 70,25 M55,60 70,75 85,60" />'); // show arrows
      }
    }, click: function() {
      if ($(this).hasClass("miniClickable")) {
        let eID = $(this).parent().attr("id").substr(8);
        currentGameRef.collection("players").get().then((querySnapshot) => {
          querySnapshot.docs.forEach(playerRefX => {
            if (playerRefX.id == eID) {
              let theirData = playerRefX.data(); let theirCards = playerRefX.data().cards;
              currentGameRef.collection("players").doc(currentUserID).get().then((doc) => {
                let myData = doc.data(); let myCards = doc.data().cards;
                for (var type in myData.trade.give) {
                  if (myData.trade.give[type]>0) {myCards[type]-=myData.trade.give[type];}
                  if (myData.trade.take[type]>0) {myCards[type]+=myData.trade.take[type];}
                }
                for (var type in myData.trade.give) {
                  if (myData.trade.give[type]>0) {theirCards[type]+=myData.trade.give[type];}
                  if (myData.trade.take[type]>0) {theirCards[type]-=myData.trade.take[type];}
                }
                currentGameRef.collection("players").doc(eID).update({ cards: theirCards });
                currentGameRef.collection("players").doc(currentUserID).update({ cards: myCards,
                  trade: { isActive: false, partners: [], give: {brick:0,lumber:0,grain:0,wool:0,ore:0}, take: {brick:0,lumber:0,grain:0,wool:0,ore:0} }
                });
                currentGameRef.get().then(game => {
                  let logger = game.data().gameLog;
                  logger.push(`<p>${myData.username} traded with ${theirData.username}.</p>`);
                  currentGameRef.update({gameLog:logger});
                });
              });
            }
          });
        });
      } else if ($(this).hasClass("activeTrade")) {
        let eID = $(this).parent().attr("id").substr(8);
        if (eID==currentUserID) { // this is my own trade offer, click to cancel
          currentGameRef.collection("players").doc(currentUserID).update({ // cancel trade
            trade: { isActive: false, partners: [], give: {brick:0,lumber:0,grain:0,wool:0,ore:0}, take: {brick:0,lumber:0,grain:0,wool:0,ore:0} }
          }).then(() => { // trade has been cancelled
            $(`#userBox-${eID}`).find(".userTrade").find("svg").html('<path stroke-width="8" d="M30,75 30,25 M15,40 30,25 45,40 M70,75 70,25 M55,60 70,75 85,60" />');
          });
        } else { // view other player's trade offer
          console.log(`view ${eID}'s trade`);
          players.forEach((playerRef) => {
            if (playerRef.id == eID) {
              let tradeOffer = playerRef.data().trade;
              let giveDivs = ""; let takeDivs = "";
              let canAccept = "";
              for (var type in tradeOffer.give) {
                if (tradeOffer.take[type]>0) { takeDivs=takeDivs+`<div class="miniCard ${type}Bg">&ndash;${tradeOffer.take[type]}</div>` }
                if (tradeOffer.give[type]>0) { giveDivs=giveDivs+`<div class="miniCard ${type}Bg">+${tradeOffer.give[type]}</div>` }
                players.forEach((playerRef2) => { if (playerRef2.id == currentUserID) {
                  let myCards = playerRef2.data().cards;
                  if (myCards[type]>=tradeOffer.take[type] && tradeOffer.take[type]>0) {canAccept = "miniClickable";} // TODO: may return false pos for 2+ res type request
                }});
              }
              let acceptOrDeny = `
              <div class="miniButton ${canAccept} acceptTrade"><svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <path stroke-width="8" d="M25,50 45,70 75,30" />
              </svg></div>
              <div class="miniButton miniClickable denyTrade"><svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <path stroke-width="8" d="M30,30 70,70 M70,30 30,70" />
              </svg></div>
              `;
              let totalOffer = takeDivs + '<div class="miniSpacer"></div>' + giveDivs + acceptOrDeny;
              $(`#userBox-${eID}`).find(".tradeOffer").html(totalOffer);
            }
          });
          $(`#userBox-${eID}`).find(".tradeOffer").toggle();
        }
      }
    } });
    $(".tradeOffer").on('click', '.acceptTrade', function(e) {
      if ($(this).hasClass("miniClickable") && !$(this).hasClass("miniSelect-yes")) {
        let offeror = $(this).parent().parent().attr("id").substr(8);
        $(".miniButton").removeClass("miniSelect-no");
        $(this).addClass("miniSelect-yes");
        currentGameRef.collection("players").doc(offeror).update({ "trade.partners": firebase.firestore.FieldValue.arrayUnion(currentUserID) });
        //console.log(`I want what ${offeror}'s selling!`);
      }
    });
    $(".tradeOffer").on('click', '.denyTrade', function(e) {
      if ($(this).hasClass("miniClickable") && !$(this).hasClass("miniSelect-no")) {
        let offeror = $(this).parent().parent().attr("id").substr(8);
        $(".miniButton").removeClass("miniSelect-yes");
        $(this).addClass("miniSelect-no");
        currentGameRef.collection("players").doc(offeror).update({ "trade.partners": firebase.firestore.FieldValue.arrayRemove(currentUserID) });
        //console.log(`I hate ${offeror}!`);
      }
    });
  });
}
// realtime update numeric fields in all user boxes
const updateUserBox = (players,currentUserID,currentGameRef) => {
  let myData;
  players.forEach(playerRef => {
    if (playerRef.id==currentUserID) { myData = playerRef.data() }
  })
  players.forEach(playerRef => {
    const player = playerRef.data(); // this player's data

    currentGameRef.get().then(gameRef => {
      let gamePhase = gameRef.data().gameState.phase; let whoseTurn = ""; let buildTurn = "";
      if (gamePhase=="initial" || gamePhase=="normal") {
        whoseTurn = gameRef.data().gameState.order[0];
      } else if (gamePhase=="build") {
        let fullTurnArr = gameRef.data().gameState.order;
        let builderArr = gameRef.data().gameState.builders;
        let buildOrder = [];
        // first, sort array to match current gameState order
        fullTurnArr.forEach(player => {
          builderArr.forEach(builder => {
            if (player==builder) {buildOrder.push(builder);}
          });
        });
        whoseTurn = buildOrder[0];
        buildTurn = "buildTurn";
      } else {
        whoseTurn = gameRef.data().gameState.order[0];
      }

      if (whoseTurn==playerRef.id) {
        $(".turnMarker").remove();
        $(`#userBox-${playerRef.id}`).prepend(`<div class="turnMarker ${buildTurn}"></div>`);
      } else {
        $(`#userBox-${playerRef.id}`).find(".turnMarker").remove();
      }
    });

    let devVP = ""; // string to fill with +1 if player has any dev card VPs
    if (currentUserID == playerRef.id) { // only show to the player who has the sneaky VPs
      if (player.devVP > 0) { devVP = "+"+player.devVP; }
    } $(`#userBox-${playerRef.id}`).find(".userIcon").find(".userVPdev").html(devVP);

    // either reaffirm white text or change to red styling if player has >7 cards
    $(`#userBox-${playerRef.id}`).find(".userInfo").find(".infoCol").find(".userRes").find(".userResTot").css("color","white");
    if (sum(player.cards) > 7) {
      $(`#userBox-${playerRef.id}`).find(".userInfo").find(".infoCol").find(".userRes").find(".userResTot").css("color","tomato");
    }

    let hasLongRoad = 0; let styleLR=""; // integer to be filled with 2 if longestRoad=true
    if (player.longestRoad) {hasLongRoad=2; styleLR='style="font-weight:bold;"';}
    let hasLargeArmy = 0; let styleLA=""; // integer to be filled with 2 if largestArmy=true
    if (player.largestArmy) {hasLargeArmy=2; styleLA='style="font-weight:bold;"';}
    let totalVPs = player.vp+hasLongRoad+hasLargeArmy;
    $(`#userBox-${playerRef.id}`).find(".userIcon").find(".userVP").html(totalVPs);

    // update four non-VP numeric values
    $(`#userBox-${playerRef.id}`).find(".userInfo").find(".infoCol").find(".userRes").find(".userResTot").html(sum(player.cards));
    $(`#userBox-${playerRef.id}`).find(".userInfo").find(".infoCol").find(".userDev").find(".userDevTot").html(sum(player.devCards)+player.devVP);
    $(`#userBox-${playerRef.id}`).find(".userInfo").find(".infoCol").find(".userRds").html(`<span ${styleLR}>R</span>&nbsp;${player.road}`);
    $(`#userBox-${playerRef.id}`).find(".userInfo").find(".infoCol").find(".userKni").html(`<span ${styleLA}>K</span>&nbsp;${player.army}`);

    // flash icon of user with an active trade
    if (player.trade.isActive) { $(`#userBox-${playerRef.id}`).find(".userTrade").addClass("activeTrade"); }
    else { $(`#userBox-${playerRef.id}`).find(".userTrade").removeClass("activeTrade"); $(`#userBox-${playerRef.id}`).find(".tradeOffer").html("").hide(); }
    // if user with trade is me, change SVG trade arrows for any player that accepted my trade
    if (currentUserID==playerRef.id && player.trade.isActive && player.trade.partners.length>0) {
      player.trade.partners.forEach((partner, i) => {
        $(`#userBox-${partner}`).find(".userTrade").find("svg").html('<path stroke-width="8" d="M25,50 45,70 75,30" />');
        $(`#userBox-${partner}`).find(".userTrade").addClass("miniClickable");
      });
    } else if (currentUserID==playerRef.id) {
      players.forEach(playerRef2 => {
        $(`#userBox-${playerRef2.id}`).find(".userTrade").find("svg").html('<path stroke-width="8" d="M30,75 30,25 M15,40 30,25 45,40 M70,75 70,25 M55,60 70,75 85,60" />');
        $(`#userBox-${playerRef2.id}`).find(".userTrade").removeClass("miniClickable");
      });
    }

    // trade clicks in the userBox
    $(".userTrade").off();
    $(".userTrade").on({click: function() {
      if ($(this).hasClass("miniClickable")) {
        let eID = $(this).parent().attr("id").substr(8);
        let myCards = myData.cards;
        for (var type in myData.trade.give) {
          if (myData.trade.give[type]>0) {myCards[type]-=myData.trade.give[type];}
          if (myData.trade.take[type]>0) {myCards[type]+=myData.trade.take[type];}
        }
        players.forEach(playerRef => {
          if (playerRef.id==eID) {
            let theirCards = playerRef.data().cards;
            for (var type in myData.trade.give) {
              if (myData.trade.give[type]>0) {theirCards[type]+=myData.trade.give[type];}
              if (myData.trade.take[type]>0) {theirCards[type]-=myData.trade.take[type];}
            }
            currentGameRef.collection("players").doc(eID).update({ cards: theirCards });
            currentGameRef.collection("players").doc(currentUserID).update({
              "cards": myCards,
              "trade.isActive": false,
              "trade.partners": []
            });
            currentGameRef.get().then(game => {
              let logger = game.data().gameLog;
              logger.push(`<p>${myData.username} traded with ${playerRef.data().username}.</p>`);
              currentGameRef.update({gameLog:logger});
            });
          }
        });
      } else if ($(this).hasClass("activeTrade")) {
        let eID = $(this).parent().attr("id").substr(8);
        if (eID==currentUserID) { // this is my own trade offer, click to cancel
          currentGameRef.collection("players").doc(currentUserID).update({ // cancel trade
            trade: { isActive: false, partners: [], give: {brick:0,lumber:0,grain:0,wool:0,ore:0}, take: {brick:0,lumber:0,grain:0,wool:0,ore:0} }
          }).then(() => { // trade has been cancelled
            $(`#userBox-${eID}`).find(".userTrade").find("svg").html('<path stroke-width="8" d="M30,75 30,25 M15,40 30,25 45,40 M70,75 70,25 M55,60 70,75 85,60" />');
          });
        } else { // view other player's trade offer
          //console.log(`view ${eID}'s trade`);
          players.forEach((playerRef) => {
            if (playerRef.id == eID) {
              let tradeOffer = playerRef.data().trade;
              let giveDivs = ""; let takeDivs = "";
              let canAccept = "";
              for (var type in tradeOffer.give) {
                if (tradeOffer.take[type]>0) { takeDivs=takeDivs+`<div class="miniCard ${type}Bg">&ndash;${tradeOffer.take[type]}</div>` }
                if (tradeOffer.give[type]>0) { giveDivs=giveDivs+`<div class="miniCard ${type}Bg">+${tradeOffer.give[type]}</div>` }
                players.forEach((playerRef2) => { if (playerRef2.id == currentUserID) {
                  let myCards = playerRef2.data().cards;
                  if (myCards[type]>=tradeOffer.take[type] && tradeOffer.take[type]>0) {canAccept = "miniClickable";} // TODO: may return false pos for 2+ res type request
                }});
              }
              let acceptOrDeny = `
              <div class="miniButton ${canAccept} acceptTrade"><svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <path stroke-width="8" d="M25,50 45,70 75,30" />
              </svg></div>
              <div class="miniButton miniClickable denyTrade"><svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <path stroke-width="8" d="M30,30 70,70 M70,30 30,70" />
              </svg></div>
              `;
              let totalOffer = takeDivs + '<div class="miniSpacer"></div>' + giveDivs + acceptOrDeny;
              $(`#userBox-${eID}`).find(".tradeOffer").html(totalOffer);
            }
          });
          $(`#userBox-${eID}`).find(".tradeOffer").toggle();
        }
      }
    }, mouseenter: function(){ // show cancellation option on mouseenter
      if ($(this).hasClass("activeTrade") && $(this).parent().attr("id").substr(8)==currentUserID) {
        $(`#userBox-${currentUserID}`).find(".userTrade").find("svg").html('<path stroke-width="8" d="M25,25 75,75 M75,25 25,75" />'); // show X
      }
    }, mouseleave: function() { // revert to trade arrows svg on mouseleave
      if ($(this).hasClass("activeTrade") && $(this).parent().attr("id").substr(8)==currentUserID) {
        $(`#userBox-${currentUserID}`).find(".userTrade").find("svg").html('<path stroke-width="8" d="M30,75 30,25 M15,40 30,25 45,40 M70,75 70,25 M55,60 70,75 85,60" />'); // show arrows
      }
    } });
  });
}


// dynamically update hand of cards for each player
const updateHand = (players,currentUserID,currentGameRef) => {
  players.forEach(playerRef => {
    var player = playerRef.data();
    if (currentUserID == playerRef.id) {
      // create/update resource cards hand
      let hand = player.cards;
      let i = 0;
      for (var card in hand) {
        $(`.${card}Card`).html(hand[card]);
      }

      //create and update dev cards hand
      let devHand = player.devCards;
      for (var card in devHand) {
        if (devHand[card] > 0) {
          $(`.${card}Card`).html(`<div class="devQ">${devHand[card]}</div>${card}`);
        } else { $(`.${card}Card`).html("?"); }
        i+=1;
      }
      isPileEmpty();
    }
  });
}
function isPileEmpty() {
  $(".card").each(function() {
    if ($(this).html()=="0" || $(this).html()=="?") {
      $(this).addClass("emptyPile");
    } else { $(this).removeClass("emptyPile"); }
  });
}

// deal with buildPhase when gameState.phase==build
const buildPhase = (gameRef,currentUserID,currentGameRef) => {
  let gamePhase = gameRef.data().gameState.phase;
  let enrolling = !gameRef.data().gameState.ready;
  let fullTurnArr = gameRef.data().gameState.order;
  if (gamePhase=="build") {
    if (enrolling) {
      $(".butt").removeClass("clickableButton").off();
      let builders = gameRef.data().gameState.builders;
      if (!builders.includes(currentUserID)) {
        $(".buildAlert").html(`
          &nbsp;&nbsp;Would you like to build between turns?
          <svg class="alert-timer" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
            <circle cx="50" cy="50" r="30" stroke="white" fill="none" stroke-width="10" />
          </svg>
          <svg class="alert-click alert-deny" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
            <path d="M30,30 70,70 M70,30 30,70" fill="none" />
          </svg>
          <svg class="alert-click alert-accept" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
            <path d="M25,50 45,70 75,30" fill="none" />
          </svg>
        `);
        let alertTimer = 5000;
        let willBuild = false;
        $(".buildAlert").slideDown();
        $(".alert-click").off();
        $(".alert-accept").on('click', function() {
          $(".alert-click").removeClass("alert-selected");
          $(".buildAlert").slideUp();
          $(this).addClass("alert-selected");
          willBuild = true;
        });
        $(".alert-deny").on('click', function() {
          $(".alert-click").removeClass("alert-selected");
          $(this).addClass("alert-selected");
          $(".buildAlert").slideUp();
        });
        setTimeout(function() {
          $(".buildAlert").slideUp();
          if (willBuild) { currentGameRef.update({ "gameState.builders": firebase.firestore.FieldValue.arrayUnion(currentUserID), "gameState.ready": true }); }
          else { currentGameRef.update({"gameState.ready": true}); }
        }, alertTimer);
      }
    } else {
      $(".buildAlert").slideUp();
      let builderArr = gameRef.data().gameState.builders;
      if (builderArr.length==0) {
        let normalOrder = gameRef.data().gameState.order;
        currentGameRef.collection("players").doc(normalOrder[0]).update({canBuild: false, myTurn: true, canRoll: true});
        currentGameRef.update({"gameState.phase": "normal", "gameState.ready": false});
      } else {
        let buildOrder = [];
        // first, sort array to match current gameState order
        fullTurnArr.forEach(player => {
          builderArr.forEach(builder => {
            if (player==builder) {buildOrder.push(builder);}
          });
        });
        if (currentUserID==buildOrder[0]) { // take your build turn
          currentGameRef.collection("players").doc(currentUserID).update({canBuild: true, myTurn: true});
        } else {currentGameRef.collection("players").doc(currentUserID).update({canBuild: false, myTurn: false});}
      }
    }
  }
}

const checkQuit = (gameRef,currentUserID,currentGameRef) => {
  let someoneQuit = !gameRef.data().ready;
  if (someoneQuit) {
    db.collection("users").doc(currentUserID).update({inGame: false}).then(() => {
      currentGameRef.collection("players").doc(currentUserID).delete().then(() => {
        alert("This game has been brought to a premature end!"); location.reload();
      });
    });
  }
}

const checkEnd = (players,currentUserID,currentGameRef) => {
  players.forEach(playerRef => {
    let vp, devVP, rVP, kVP;
    vp = playerRef.data().vp;
    devVP = playerRef.data().devVP;
    if (playerRef.data().longestRoad) {rVP = 2;} else {rVP = 0;}
    if (playerRef.data().largestArmy) {kVP = 2;} else {kVP = 0;}
    let total = vp+devVP+rVP+kVP;
    if (total>=10) { // TODO: decide on what the last screen will look like
      // first, copy game data over to archive
      currentGameRef.get().then(doc => {
        db.collection("archive").doc(doc.id).set(doc.data());
        doc.data().players.forEach(pID => {
          currentGameRef.collection("players").doc(pID).get().then(doc2 => {
            db.collection("archive").doc(doc.id).collection("players").doc(pID).set(doc2.data());
          });
        });
      });
      // then, delete this user's data on window close, and game data if final user
      $(window).on("beforeunload", function() {
        currentGameRef.collection("players").get().then(snap => {
          let playersLeft = snap.size;
          if (playersLeft<=1) {
            currentGameRef.collection("players").doc(currentUserID).delete().then(() => {
              currentGameRef.delete();
            });
          } else {
            currentGameRef.collection("players").doc(currentUserID).delete();
            currentGameRef.update({ready:false});
          }
        });
        return confirm("Do you really want to close?");
      });
      // then, play the grand finale for our esteemed guests
      $(".alert").html(`<div id="winMsg">${playerRef.data().username} is the winner!</div>`).slideDown();
      $(".usersContainer").delay(2000).fadeOut(1);
      $("#gameButtonContainer").delay(2000).fadeOut(1);
      $(".buttonBar").delay(3000).fadeOut(1);
      $(".cardBar").delay(4000).fadeOut(1);
      setTimeout(function() {
        $(".tokenNumber").hide();
      }, 6000);
      setTimeout(function() {
        $(".tokenNumber").show();
        $("#boardPieces").hide();
      }, 8000);
      $(".alert").delay(10000).animate({height: "95vh", width: "95vw", "margin-left": "2.5vw", transition: "height, width, margin-left"}, 2000);
      $("#winMsg").delay(10000).fadeOut(500);
      setTimeout(function() {
        $("#boardTiles > line").hide();
        $("#boardTiles > circle").hide();
        $(".tokenDots").hide();
        $(".robberPiece").hide();
        $(".boardZoom").hide();
      }, 1000);
      setTimeout(function() {
        $(".boardFrame").hide();
      }, 10000);
      setTimeout(function() {
        $(".alert").html(`
          <div id="poem">
          <div id="sec1" class="sec">
          When all the sheep have been <a href="https://www.merriam-webster.com/dictionary/like%20a%20lamb%20to%20the%20slaughter">slaughtered</a>,<br>
          for springtime pastures martyred,<br>
          which of their most worldly would have been wise?<br>
          Where will the <a href="https://www.biblegateway.com/passage/?search=John%2010%3A11-18&version=KJV">good shepherd</a> lead His empty flock?<br>
          What <a href="https://lewebpedagogique.com/anglais/wp-content/blogs.dir/16/files/lamb-to-the-slaughter.pdf">leg of mutton</a> clubbed the victim,<br>
          or <a href="https://www.dailymotion.com/video/x70l4os">fed</a> the investigation?<br>
          <br></div><div id="sec2" class="sec">
          The mountains of ore will have been made low,<br>
          the <a href="https://kftc.org/valley-fills">hollow fill</a> valleys towering high.<br>
          all selfless summits <a href="https://www.poetryfoundation.org/poetrymagazine/browse?contentId=24569">conquered</a> by<br>
          the coughing conned to razing the <a href="https://etc.usf.edu/lit2go/114/the-poems-of-emily-dickinson-series-one/2624/nature-poem-21-the-mountain/">eternal chair</a><br>
          for the elect not <a href="https://www.poemhunter.com/poem/miners/">wistful</a> of that former earth<br>
          before assets, before settling, before <a href="https://www.youtube.com/watch?v=BsRSL3duSko">cultivation</a>.<br>
          <br></div><div id="sec3" class="sec">
          Brick upon brick road will have been built<br>
          from the neoliberal <a href="http://enlacezapatista.ezln.org.mx/2021/01/01/part-one-a-declaration-for-life/">clay</a> of a
          <a href="https://www.cia.gov/readingroom/docs/DOC_0000134974.pdf">CIA</a>-sponsored <a href="https://www.bbc.com/news/av/stories-48638209">coup</a>,<br>
          or the cheap plastic of a <a href="https://www.historytoday.com/archive/iranian-oil-fields-are-nationalised">nationalized</a> middle eastern well,<br>
          or the glow of a <a href="https://www.haymarketbooks.org/books/1468-dying-for-an-iphone">retina display</a> assembled by low-wage hands,<br>
          for my entertainment<br>
          when my work week was hard.<br>
          <br></div><div id="sec4" class="sec">
          I will hunger for the <a href="https://www.vangoghmuseum.nl/en/collection/s0049V1962">wheat fields</a><br>
          with an unfed spirit that never plowed,<br>
          that consumed <a href="https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0136580">endless</a> waves of grain,<br>
          that never dug in the <a href="https://www.youtube.com/watch?v=Uz5o4EjCNLg">everyday struggle</a>,<br>
          only to remain the rude, colonial neighbor<br>
          and to never reap or taste or glimpse harvest.<br>
          <br></div><div id="sec5" class="sec">
          My problems are all made of <a href="https://en.wikipedia.org/wiki/Priapea_68">wood</a><br>
          that over time <a href="https://www.poetryfoundation.org/poems/51734/time-to-come">rots</a> and shows its faults<br>
          in the charming knots where my pride is caught,<br>
          that built my home and <a href="https://youtu.be/UqY9KFvb7_c">must be good</a>,<br>
          but I’ll have never succeeded, only failed to be humble,<br>
          when I knew this <a href="https://www.amazon.com/Catan-Studios-cantan2017/dp/B00U26V4VQ">game</a> and played as the
          <a href="https://www.crisisgroup.org/global/10-conflicts-watch-2021">world</a> crumbled,<br>
          <br></div><div id="sec6" class="sec">
          when all the sheep have been slaughtered.
          </div><br></div>
          <div id="exitGame">EXIT</div>
        `);
        $("#poem").find(".sec").find("a").attr("target","_blank");
        $("#poem").fadeIn(500);
        $("#sec1").delay(1000).fadeIn(500);
        $("#sec2").delay(1500).fadeIn(500);
        $("#sec3").delay(2000).fadeIn(500);
        $("#sec4").delay(2500).fadeIn(500);
        $("#sec5").delay(3000).fadeIn(500);
        $("#sec6").delay(3500).fadeIn(500);
        $("#exitGame").delay(5500).fadeIn(500);
        $("#exitGame").on('click', function() {
          window.location.href = ".";
        });
      }, 10500);
    }
  });
};



/*
//this will be the first check within an onAuthStateChanged if(user) {} else {}
db.collection("games").get().then(querySnapshot => {
  querySnapshot.forEach(doc => {
    doc.data().collection("players").doc(auth.currentUser.uid).get().then(player => {
      player.data();
    });
  });
});
*/




/*
GRAVEYARD

class User {
  constructor(name,color,vp,cards,dev,road,army,devVP) {
    this.name = name;
    this.color = color;
    this.vp = vp;
    this.cards = cards;
    this.devCards = dev;
    this.road = road;
    this.army = army;
    this.devVP = devVP;
  }
  get cardTotal() {
    return this.getCardTotal();
  }
  getCardTotal() {
    let arrTot = Object.values(this.cards).reduce((a,b) => a + b, 0);
    return arrTot;
  }
  get devCardTotal() {
    return this.getDevCardTotal();
  }
  getDevCardTotal() {
    let arrTot = Object.values(this.devCards).reduce((a,b) => a + b, 0);
    return arrTot;
  }
}

let user1 = new User("egedrich","#FF7F3A",3,{brick:1,lumber:1,grain:2,wool:3,ore:2},{k:0,r:0,y:0,m:0},4,2,0); // ED801A
let user2 = new User("paddyLB","#1883BC",3,{brick:1,lumber:1,grain:0,wool:0,ore:0},{k:1,r:0,y:0,m:0},3,1,0);
let user3 = new User("confucius","#E63946",6,{brick:0,lumber:0,grain:3,wool:3,ore:3},{k:0,r:0,y:0,m:0},6,0,0);
let user4 = new User("merylStreep","darkcyan",2,{brick:0,lumber:0,grain:2,wool:0,ore:3},{k:1,r:0,y:0,m:1},2,0,0);
let user5 = new User("whitman","#D5E354",6,{brick:1,lumber:1,grain:1,wool:1,ore:0},{k:0,r:0,y:0,m:0},5,3,0);
let user6 = new User("joniM","#942263",5,{brick:2,lumber:2,grain:2,wool:2,ore:3},{k:1,r:0,y:1,m:0},6,1,0);
let users = [user1,user2,user3,user4,user5,user6];



<div class="userBox">
  <div class="userName">MACAVITY69</div>
  <div class="userTradeContainer">
    <div class="userTrade">
      <svg class="iconShow" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path stroke-width="8" d="M30,75 30,25 M15,40 30,25 45,40 M70,75 70,25 M55,60 70,75 85,60" />
      </svg>
      <div class="tradeOffer"></div>
    </div>
  </div>
  <div class="userIcon"><span class="userVP">2</span><sup class="userVPdev"></sup></div>
  <div class="userInfo">
    <div class="infoCol">
      <div class="userRes"><div class="userInfoCard"></div>=7</div>
      <div class="userDev"><div class="userInfoCard">?</div>=0</div>
    </div>
    <div class="infoCol">
      <div class="userKni">K=0</div>
      <div class="userRds">R=0</div>
    </div>
  </div>
</div>

*/
