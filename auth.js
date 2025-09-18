//get data
db.collection("users").onSnapshot(snapshot => {
  games(snapshot.docs);
  friends(snapshot.docs);
});

//listen for login/logout state
auth.onAuthStateChanged(function(user) {
  if (user) {
    // User is signed in.
    $(".notSignedIn").hide();
    $(".signedIn").show();
    setupUI(user);
    db.collection("users").doc(user.uid).update({online: true});
    logoutUser(user);
  } else {
    // No user is signed in.
    $(".signedIn").hide();
    $(".notSignedIn").show();
    $("#background").html("");
  }
});

//signing up a user
$("#signup-form").submit(function(e) {
  e.preventDefault();
  var firstName = $("#signup-fname")[0].value;
  var lastName = $("#signup-lname")[0].value;
  var username = $("#signup-uname")[0].value;
  var email = $("#signup-email")[0].value;
  var password = $("#signup-pass2")[0].value;
  var newsletter = $("#subscribeNews")[0].checked;
  if (email.length < 4) {
    alert('Please enter an email address.');
    return;
  }
  if (password.length < 4) {
    alert('Please enter a password.');
    return;
  }
  if (!($("#signup-pass1")[0].value == password)) {
    $("#signup-pass2").css("border-color","tomato");
    return;
  }
  auth.createUserWithEmailAndPassword(email, password).catch(function(error) {
    var errorCode = error.code;
    var errorMessage = error.message;
    if (errorCode == 'auth/weak-password') {
      alert('The password is too weak.');
    } else {
      alert(errorMessage);
    }
    console.log(error);
  })
  .then(cred => {
    cred.user.displayName = username;
    return db.collection("users").doc(cred.user.uid).set({
      name: {
        first: firstName,
        last: lastName
      },
      username: username,
      email: email,
      joined: cred.user.metadata.creationTime,
      online: true,
      friends: {},
      game: {},
      inGame: false,
      newsletter: newsletter
    });
  }).then(() => {
    $("#signup-form")[0].reset();
  });
});

//logging in a user
$("#login-form").submit(function(e) {
  e.preventDefault();
  // get values from input boxes
  var name = $("#login-email")[0].value;
  var password = $("#login-pass")[0].value;
  // check if name is username or email
  let email, isEmail=false;
  for (let i=0; i<name.length; i++) {
    if (name[i]=="@") {isEmail=true;}
  }
  if (isEmail) {
    email = name;
    firebase.auth().setPersistence(firebase.auth.Auth.Persistence.LOCAL)
    .then(function() {
      return auth.signInWithEmailAndPassword(email, password).then(cred => {
        console.log(cred.user);
        $("#login-form")[0].reset();
      });
    }).catch(function(error) { var errorCode = error.code; var errorMessage = error.message; alert("I am not familiar with this email/password combo!") });
  }
  else {
    db.collection("users").where("username", "==", name).get().then(querySnapshot => {
      if (querySnapshot.size==0) {alert(`I am not familiar with this username!`);}
      else if (querySnapshot.size==1) {
        email = querySnapshot.docs[0].data().email;
        firebase.auth().setPersistence(firebase.auth.Auth.Persistence.LOCAL)
        .then(function() {
          return auth.signInWithEmailAndPassword(email, password).then(cred => {
            console.log(cred.user);
            $("#login-form")[0].reset();
          });
        }).catch(function(error) { var errorCode = error.code; var errorMessage = error.message; });
      }
    });
  }
});

//logging out a user
const logoutUser = (user) => {
  $("#logoutButton").off();
  $("#logoutButton").on('click', function() {
    db.collection("users").doc(user.uid).update({online: false}).then(() => {
      return auth.signOut();
    }).then(() => {
      $("form").hide();
      $("p").show();
    });
  });
};
