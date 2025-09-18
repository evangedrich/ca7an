const setupUI = (user) => {
  if (user) {
    // when logged in...
    db.collection("users").doc(user.uid).get().then(doc => {
      // fill user info
      let firstName = doc.data().name.first;
      let lastName = doc.data().name.last;
      let username = doc.data().username;
      const userInfo = `
        <li class="userInfoItem"><span id="info-firstName">${firstName}</span> <span id="info-lastName">${lastName}</span></li>
        <li class="userInfoItem">a.k.a. "<span id="info-username">${username}</span>"</li>
        <li class="userInfoItem"><span id="info-email">${user.email}</span></li>
        <li id="passReset">change password</li>
        <li id="deleteAccount">delete account</li>
      `;
      $("#userInfo").html(userInfo);
      editUserInfo(user);
      resetPassword(user);
      deleteAccount(user);
    });
    db.collection("users").get().then(querySnapshot => {
      games(querySnapshot.docs);
      friends(querySnapshot.docs);
    });
    runBg();
  } else {
    $("#userInfo").html("");
  }
}

//setup landing page shape drop background
const runBg = () => {
  let shapeTot = 55;
  for (let i=0; i<shapeTot; i++) {
    let randDelay = Math.random()*10000;
    let randShape = Math.floor(Math.random()*4)+1;
    let randSpeed = (Math.random()*4)+8;
    setTimeout(function() {
      $("#background").append(`
        <div class="shapeBox" style="left:${i*10/(shapeTot/11)}vw;animation-duration:${randSpeed}s">${getShape(randShape)}</div>
      `);
    }, randDelay);
  }
};
const getShape = (name) => {
  if (name==2) {
    let svg = `
    <svg class="shape" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <rect x="5" y="5" width="90" height="90"  />
    </svg>`;
    return svg;
  } else if (name==1) {
    let svg = `
    <svg class="shape" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="45" />
    </svg>`;
    return svg;
  } else if (name==3) {
    let svg = `
    <svg class="shape" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <path d="M5,95 95,95 50,17 z" />
    </svg>`;
    return svg;
  } else if (name>3) {
    return Math.floor(Math.random()*5)+2;
  }
};

//user info clickability
function editUserInfo(user) {
  $(".userInfoItem span").attr("contentEditable", true);
  $(".userInfoItem span").attr("title", "Click text to edit,\nenter to confirm");
  $(".userInfoItem span").keypress(function (evt) {
    var keycode = evt.charCode || evt.keyCode;
    if (keycode  == 13) { //Enter key's keycode
      db.collection("users").doc(user.uid).update({
        name: {
          first: $("#info-firstName").html(),
          last: $("#info-lastName").html()
        },
        username: $("#info-username").html(),
        email: $("#info-email").html()
      }).then(alert("Your info has been updated!"));
      $(".userInfoItem").css("caret-color","transparent");
      return false;
    }
  });
  $("#userInfo").on("click", "li.userInfoItem", function(){
    $(".userInfoItem").css("caret-color","inherit");
  });
}
function resetPassword(user) {
  $("#passReset").off();
  $("#userInfo").on("click", "li#passReset", function(){
    auth.sendPasswordResetEmail(user.email).then(() => { alert("Check your email and follow the link to change your password."); });
  });
}
function deleteAccount(user) {
  $("#userInfo").on("click", "li#deleteAccount", function(){
    if (confirm("Are you sure you want to delete your account? It's just, we've had such fun times together, I don\'t know what I\'ll do without you.")) {
      auth.currentUser.delete().then(function(){
        db.collection("users").doc(user.uid).delete();
        console.log("Account deleted.");
      });
    } else {
      console.log("You\'re back! Never scare me like that again.");
    }
  });
}

//toggle logged out forms
$("#loginButton").click(function(){
  $("#loginButton").toggleClass("openMenuItem");
  $("#login-form").slideToggle();
  $("#signupButton").slideToggle();//animate({width: 'toggle'});;
});
$("#signupButton").click(function(){
  $("#signupButton").toggleClass("openMenuItem");
  $("#signup-form").slideToggle();
  $("#loginButton").slideToggle();//animate({width: 'toggle'});;
});

//toggle logged in buttons
$("#userInfoButton").click(function() {
  $("#userInfoButton").toggleClass("openMenuItem");
  $("#userInfo").slideToggle();
  $("#createGameButton").slideToggle();
  $("#joinGameButton").slideToggle();
  $("#addFriendsButton").slideToggle();
  $("#logoutButton").slideToggle();
});
$("#createGameButton").click(function() {
  $("#createGameButton").toggleClass("openMenuItem");
  $("#activeUsers").slideToggle();
  $("#joinGameButton").slideToggle();
  $("#addFriendsButton").slideToggle();
  $("#userInfoButton").slideToggle();
  $("#logoutButton").slideToggle();
});
$("#joinGameButton").click(function() {
  $("#joinGameButton").toggleClass("openMenuItem");
  $("#activeInvites").slideToggle();
  $("#createGameButton").slideToggle();
  $("#addFriendsButton").slideToggle();
  $("#userInfoButton").slideToggle();
  $("#logoutButton").slideToggle();
});
$("#addFriendsButton").click(function() {
  $("#addFriendsButton").toggleClass("openMenuItem");
  $("#addFriends").slideToggle();
  $("#createGameButton").slideToggle();
  $("#joinGameButton").slideToggle();
  $("#userInfoButton").slideToggle();
  $("#logoutButton").slideToggle();
  setTimeout(function() {
    $("#searchField")[0].value = "";
    $('#searchResults').html('');
  },400);
});

if (!($("input[name=signup-pass1]").value == $("input[name=signup-pass2]").value)) {
  $("input[name=signup-pass2]").css("border-color","tomato");
}


//// ~~~~ **** GAMES **** ~~~~ \\\\
const games = (users) => {
  let activeUsers = [], allFriends = {}, allInvited = {}, imInvited = [], theirList = {}, imInGame = false;
  users.forEach(user => {
    let online = user.data().online;
    if (online && user.id!==auth.currentUser.uid) {
      activeUsers.push(user.id);
    } if (user.id==auth.currentUser.uid) {
      allFriends = user.data().friends;
      allInvited = user.data().game;
      imInGame = user.data().inGame;
    } else if (auth.currentUser.uid in user.data().game) {
      imInvited.push(user.id);
      theirList = user.data().game;
    }
  });
  // write list of friends i can invite under create game
  $("#activeUsers").html('');
  if (activeUsers.length>0) {
    users.forEach(user => {
      if (activeUsers.includes(user.id) && (user.id in allFriends)) {
        let inv = ""; let pl = "+"; if (user.id in allInvited) { inv="includedUser"; pl = ""; }
        if (allInvited[user.id]) { inv="acceptedInvite"; pl = "&#9856;"; }
        let liActiveUser = `<li id="active-${user.id}" class="activeUser ${inv}"><span class="addRemove">${pl}</span> ${user.data().username}</li>`;
        $("#activeUsers").prepend(liActiveUser);
      }
    });
  } else {
    $("#activeUsers").prepend('<li class="inactiveText">no active users</li>');
  }
  // write list of friends who invited me under join game
  $("#activeInvites").html('');
  if (imInvited.length>0) {
    users.forEach(user => {
      if (imInvited.includes(user.id)) {
        let liActiveInv = '';
        if (theirList[auth.currentUser.uid]) {
          liActiveInv = `<li class="waitingToStart"><span class="spinMe" style="line-height:22px;">&there4;</span> wait for ${user.data().username}</li>`;
        } else { liActiveInv = `<li id="invite-${user.id}" class="activeInvite"><span style="line-height:0px;">&there4;</span> ${user.data().username}</li>`; }
        $("#activeInvites").prepend(liActiveInv);
      }
    });
  } else {
    $("#activeInvites").prepend('<li class="inactiveText">no active invites</li>');
  }
  if (imInGame && $("#beginGame").length==0) { $("#activeInvites").append('<button id="beginGame" class="gameButton" onclick="goToGame()">PLAY</button>'); }
  // include create game button when ready
  let totalRSVPs = 0;
  for (let rsvp in allInvited) {
    if (allInvited[rsvp]) {totalRSVPs+=1;}
  } if (totalRSVPs>=1 && totalRSVPs<=5) {
    if (imInGame) {$("#activeUsers").append('<button id="beginGame" class="gameButton" onclick="goToGame()">PLAY</button>');}
    else {$("#activeUsers").append('<button id="createGameData" class="gameButton" onclick="createGameData()">CREATE GAME</button>');}
  }
};
// online user list clickability
$("#activeUsers").on("click", "li.activeUser", function(){
  let invitedFriend = $(this).attr("id").substr(7);
  let query = `game.${invitedFriend}`
  if ($(this).hasClass("acceptedInvite")) {
    $(this).removeClass("acceptedInvite");
    $(this).find(".addRemove").html("+");
    db.collection("users").doc(auth.currentUser.uid).update({ [query]: firebase.firestore.FieldValue.delete() });
  } else if ($(this).hasClass("includedUser")) {
    $(this).removeClass("includedUser");
    $(this).find(".addRemove").html("+");
    db.collection("users").doc(auth.currentUser.uid).update({ [query]: firebase.firestore.FieldValue.delete() });
  } else {
    $(this).addClass("includedUser");
    $(this).find(".addRemove").html("");
    db.collection("users").doc(auth.currentUser.uid).update({ [query]: false });
  }
});
// active invite list clickability
$("#activeInvites").on("click", "li.activeInvite", function(){
  let hostID = $(this).attr("id").substr(7);
  let query = `game.${auth.currentUser.uid}`;
  db.collection("users").doc(hostID).update({ [query]: true });
});
// create game button clickability
let createGameData = () => {
  if (!($("#createGameData")).hasClass("wait")) {
    $("#createGameData").removeClass("gameButton").addClass("wait").html(" . . . ")
    db.collection("users").doc(auth.currentUser.uid).get().then(doc => {
      let gamers = doc.data().game;
      gamers[auth.currentUser.uid] = true;
      prepGameData(gamers,auth.currentUser.uid);
    });
    setTimeout(function() {
      $("#createGameData").remove();
      if ($("#beginGame").length==0) {
        $("#activeUsers").append('<button id="beginGame" class="gameButton" onclick="goToGame()">PLAY</button>');
      }
    }, 500);
  }
};
let goToGame = () => {
  db.collection("users").doc(auth.currentUser.uid).update({game: {}, inGame: false}).then(() => {
    window.location.href = "game.html";
    /*let docEl = document.documentElement;
    if (docEl.requestFullscreen) {docEl.requestFullscreen().then(() => {window.location.href = "game.html";});}
    else if (docEl.webkitRequestFullscreen) {docEl.webkitRequestFullscreen().then(() => {window.location.href = "game.html";});}
    else if (docEl.msRequestFullscreen) {docEl.msRequestFullscreen().then(() => {window.location.href = "game.html";});}*/
  });
};


//// ~~~~~ **** FRIENDS **** ~~~~ \\\\
const searchUsers = () => {
  let searchText = $("#searchField")[0].value;
  db.collection("users").where("username","==",searchText).get().then((querySnapshot) => {
    if (querySnapshot.docs.length>0) {
      $("#searchField")[0].value = "";
      $('#searchResults').show();
      querySnapshot.forEach(doc => {
        db.collection("users").doc(auth.currentUser.uid).get().then(doc2 => {
          if (doc.id==auth.currentUser.uid) { // catch own name input
            alert("Feeling yourself, huh?")
          } else if (doc2.data().friends.hasOwnProperty(doc.id)) { // catch already friends input
            alert(`You\'re already friends with ${doc.data().username}! If you want something more, tell them that, ok?`);
          } else {
            //$('#searchResults').html(`<li class="addFriend">add <span id="add-${doc.id}">${doc.data().username}</span>?</li>`);
            if (confirm(`Add ${doc.data().username}?`)) {
              let myUID = auth.currentUser.uid;
              let friendUID = doc.id;
              let query = `friends.${friendUID}`;
              db.collection("users").doc(myUID).update({[query]: false});
            } else {
              console.log("do not add");
            }
          }
        });
      });
    } else {
      let msg;
      if (searchText.length>0) {msg = `Sorry, I don\'t know a ${searchText}. Check the capitalization and spelling, then try again.`;}
      else {msg = "Try inputting a name first this time!"}
      alert(msg);
    }
  });
};
$("#searchButton").on('click', searchUsers); // run searchUsers function on button
$("#searchField").on('keypress', function(e) { if (e.keyCode==13) {searchUsers();} }); // run searchUsers function on enter
$("#searchResults").on('click', 'li.addFriend', function() {
  let myUID = auth.currentUser.uid;
  let friendUID = $(this).find("span").attr("id").substr(4);
  $(this).parent().html('');
  let query = `friends.${friendUID}`;
  db.collection("users").doc(myUID).update({[query]: false});
});
const friends = (users) => {
  let myRequests = [];
  // this will handle compiling IDs of users who've added me as a friend
  users.forEach(userRef => {
    let friends = userRef.data().friends;
    for (let fID in friends) {
      if (friends.hasOwnProperty(fID)) { // if obj not empty
        if (fID==auth.currentUser.uid && !friends[fID]) {
          myRequests.push(userRef.id);
        }
      }
    }
  });
  // this will write out invitations from the IDs compiled above
  $("#requestList").html("");
  if (myRequests.length>0) {
    myRequests.forEach(request => {
      db.collection("users").doc(request).get().then(doc => {
        if ($(`#accept-${doc.id}`).length==0) {
          $("#requestList").prepend(`
            <li id="accept-${doc.id}" class="request">${doc.data().username}? <span class="yes">yes</span> or <span class="no">no</span></li>
          `);
        }
      });
    });
  } else {
    $("#requestList").html('<li class="inactiveText">no new friends</li>');
  }
  // this will write out my confirmed and pending friends
  users.forEach(userRef => {
    if (userRef.id == auth.currentUser.uid) {
      let myFriends = userRef.data().friends;
      $("#friendList").html("");
      let xF = '[<span class="deleteFriend">x</span>]'
      if (Object.keys(myFriends).length>0) {
        for (let fID in myFriends) {
          db.collection("users").doc(fID).get().then(doc => {
            if (myFriends[fID]) {
              if ($(`#friend-${doc.id}`).length==0) { $("#friendList").prepend(`<li id="friend-${doc.id}">${doc.data().username} ${xF}</li>`); }
            } else {
              if ($(`#friend-${doc.id}`).length==0) { $("#friendList").prepend(`<li id="friend-${doc.id}"><i>${doc.data().username}</i> (...) ${xF}</li>`); }
            }
          });
        }
      } else {
        $("#friendList").html('<li class="inactiveText">no old friends</li>');
      }
    }
  });
};
$("#requestList").on('click', 'span.yes', function() {
  let myUID = auth.currentUser.uid;
  let friendUID = $(this).parent().attr("id").substr(7);
  let myQuery = `friends.${friendUID}`; let friendQuery = `friends.${myUID}`;
  db.collection("users").doc(friendUID).update({ [friendQuery]: true }).then(() => {
    db.collection("users").doc(myUID).update({ [myQuery]: true });
  });
});
$("#requestList").on('click', 'span.no', function() {
  let myUID = auth.currentUser.uid;
  let friendUID = $(this).parent().attr("id").substr(7);
  let query = `friends.${myUID}`;
  db.collection("users").doc(friendUID).update({ [query]: firebase.firestore.FieldValue.delete() });
});
$("#friendList").on('click', 'span.deleteFriend', function() {
  let myUID = auth.currentUser.uid;
  let friendUID = $(this).parent().attr("id").substr(7);
  let query1 = `friends.${friendUID}`;
  let query2 = `friends.${myUID}`;
  db.collection("users").doc(myUID).update({ [query1]: firebase.firestore.FieldValue.delete() });
  db.collection("users").doc(friendUID).update({ [query2]: firebase.firestore.FieldValue.delete() });
});
