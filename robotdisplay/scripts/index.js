// Read URL params set by homepage
var urlParams = new URLSearchParams(window.location.search);
var isAdmin = urlParams.get('role') === 'admin';
var lockedRobotId = urlParams.get('robotId') !== null ? parseInt(urlParams.get('robotId')) : (isAdmin ? null : 0);

var config = new Config();
var db = new Database(config.config, null);
var currentRobot = lockedRobotId !== null ? lockedRobotId : 0;
var robotNames = [];
var robotsLoaded = false;

// Prevent database.js from signing in anonymously — require Google login from homepage
Database.handleAuthStateChange = function(user) {
  if (user && !user.isAnonymous && Database.readyCallback) {
    Database.readyCallback(user);
  }
};

function waitForAuth() {
  if (typeof firebase !== 'undefined' && firebase.auth) {
    firebase.auth().onAuthStateChanged(function(user) {
      if (!user || user.isAnonymous) {
        window.location.href = '../index.html';
        return;
      }
      if (!robotsLoaded) {
        robotsLoaded = true;
        firebase.database().ref('/adminUids/' + user.uid).once('value').then(function(snap) {
          isAdmin = snap.val() === true;
          loadRobots();
        }).catch(function() {
          isAdmin = false;
          loadRobots();
        });
      }
    });
  } else {
    setTimeout(waitForAuth, 200);
  }
}
waitForAuth();

function loadRobots() {
  if (!isAdmin) {
    firebase.database().ref('/robots/' + currentRobot).once('value').then(function(snapshot) {
      var robot = snapshot.val();
      // Same as the home page shows: the robot's number, not its name.
      var robotName = '🤖 Robot ' + currentRobot;
      var bar = document.querySelector('.selector-bar');
      if (bar) {
        bar.innerHTML = '<span style="font-size:1rem;font-weight:600;color:#374151;">Your Robot:</span>'
          + '<span style="font-size:1rem;font-weight:700;color:#1a1a2e;">' + robotName + '</span>';
      }
    });
    return;
  }

  firebase.database().ref('/robots/').once('value').then(function(snapshot) {
    var robots = snapshot.val();
    if (!robots) return;

    var robotArray = Array.isArray(robots) ? robots : Object.values(robots);
    robotNames = robotArray.map(function(r) { return r ? (r.name || '') : ''; });

    var robotListHTML = '';
    robotArray.forEach(function(robot, i) {
      if (!robot) return;
      robotListHTML += "<a class='dropdown-item' href='#' onclick='selectRobot(" + i + ")'>" + robot.name + "</a>";
    });

    document.getElementById('robots').innerHTML = robotListHTML;
    document.getElementById('selectedRobot').innerHTML = robotNames[currentRobot] || ('Robot ' + currentRobot);
  });
}

function selectRobot(robotId) {
  if (!isAdmin) return;
  currentRobot = robotId;
  document.getElementById('selectedRobot').innerHTML = robotNames[currentRobot];
}

function startPageWithRobot(pageName) {
  if (currentRobot < 0) { alert('Please select a robot first.'); return; }
  window.location.href = pageName + '.html?robot=' + currentRobot;
}
