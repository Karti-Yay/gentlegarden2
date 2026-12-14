(function () {
  "use strict";

  // ---------- tweak these if you like ----------
  var PETAL_COUNT = 14;   // falling petals
  var SPARKLE_COUNT = 6;  // twinkles
  var FLOWERS = [         // [x as % of screen width, stem height, size, emoji, sway seconds]
    [4, 120, 34, "\uD83C\uDF38", 4.2],
    [20, 70, 28, "\uD83C\uDF3C", 3.6],
    [38, 150, 32, "\uD83C\uDF37", 4.8],
    [58, 90, 30, "\uD83C\uDF38", 3.9],
    [75, 140, 34, "\uD83C\uDF3A", 4.5],
    [90, 80, 28, "\uD83C\uDF3C", 3.4]
  ];
  var PETAL_COLORS = ["#FFB6D5", "#FFCDE2", "#FFE1F0", "#E2C4FA"];
  // ---------------------------------------------

  var React = vendetta.metro.common.React;
  var RN = vendetta.metro.common.ReactNative;
  var findByName = vendetta.metro.findByName;
  var after = vendetta.patcher.after;

  var View = RN.View, Text = RN.Text, Animated = RN.Animated, Easing = RN.Easing;
  var h = React.createElement;
  var win = RN.Dimensions.get("window");
  var W = win.width, H = win.height;

  function rand(a, b) { return a + Math.random() * (b - a); }

  // Never let a bug in the decoration take the chat down with it.
  class Safe extends React.Component {
    constructor(p) { super(p); this.state = { bad: false }; }
    static getDerivedStateFromError() { return { bad: true }; }
    componentDidCatch() {}
    render() { return this.state.bad ? null : this.props.children; }
  }

  function loopSway(v, seconds) {
    return Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: seconds * 500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(v, { toValue: 0, duration: seconds * 500, easing: Easing.inOut(Easing.sin), useNativeDriver: true })
    ]));
  }

  function Petal(props) {
    var c = props.cfg;
    var fall = React.useRef(new Animated.Value(c.start)).current;
    var sway = React.useRef(new Animated.Value(0)).current;
    var spin = React.useRef(new Animated.Value(0)).current;
    React.useEffect(function () {
      var first = Animated.timing(fall, { toValue: 1, duration: c.dur * (1 - c.start), easing: Easing.linear, useNativeDriver: true });
      var rest = Animated.loop(Animated.timing(fall, { toValue: 1, duration: c.dur, easing: Easing.linear, useNativeDriver: true }));
      first.start(function (r) { if (r.finished) { fall.setValue(0); rest.start(); } });
      var s = loopSway(sway, c.swaySec); s.start();
      var sp = Animated.loop(Animated.timing(spin, { toValue: 1, duration: c.spinSec * 1000, easing: Easing.linear, useNativeDriver: true }));
      sp.start();
      return function () { first.stop(); rest.stop(); s.stop(); sp.stop(); };
    }, []);
    return h(Animated.View, {
      style: {
        position: "absolute", left: c.x, top: 0, width: c.size, height: c.size * 1.35,
        borderRadius: c.size, backgroundColor: c.color, opacity: c.opacity,
        transform: [
          { translateY: fall.interpolate({ inputRange: [0, 1], outputRange: [-40, H + 40] }) },
          { translateX: sway.interpolate({ inputRange: [0, 1], outputRange: [-c.amp, c.amp] }) },
          { rotate: spin.interpolate({ inputRange: [0, 1], outputRange: [c.rot + "deg", (c.rot + 360) + "deg"] }) }
        ]
      }
    });
  }

  function Sparkle(props) {
    var c = props.cfg;
    var t = React.useRef(new Animated.Value(0)).current;
    React.useEffect(function () {
      var l = loopSway(t, c.sec); l.start();
      return function () { l.stop(); };
    }, []);
    return h(Animated.Text, {
      style: {
        position: "absolute", left: c.x, top: c.y, fontSize: c.size, color: "#FFFFFF",
        opacity: t.interpolate({ inputRange: [0, 1], outputRange: [0.1, 0.95] }),
        transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.2] }) }]
      }
    }, "\u2726");
  }

  function Flower(props) {
    var f = props.cfg;
    var sway = React.useRef(new Animated.Value(0)).current;
    React.useEffect(function () {
      sway.setValue(f.phase);
      var l = loopSway(sway, f.sec); l.start();
      return function () { l.stop(); };
    }, []);
    var ch = f.stem + f.size;
    return h(Animated.View, {
      style: {
        position: "absolute", left: f.x, bottom: -6, width: f.size * 1.4, height: ch, alignItems: "center",
        transform: [
          { translateY: ch / 2 },
          { rotate: sway.interpolate({ inputRange: [0, 1], outputRange: ["-7deg", "7deg"] }) },
          { translateY: -ch / 2 }
        ]
      }
    },
      h(View, { style: { position: "absolute", top: f.size * 0.8, bottom: 0, width: 3, borderRadius: 2, backgroundColor: "#A8D5B5" } }),
      h(Text, { style: { fontSize: f.size } }, f.emoji)
    );
  }

  function Garden() {
    var data = React.useMemo(function () {
      var petals = [], sparkles = [], flowers = [], i;
      for (i = 0; i < PETAL_COUNT; i++) {
        petals.push({
          x: rand(0, W), size: rand(7, 13), color: PETAL_COLORS[i % PETAL_COLORS.length], opacity: rand(0.55, 0.9),
          dur: rand(11000, 20000), start: Math.random(), amp: rand(14, 34), swaySec: rand(2.5, 5),
          spinSec: rand(6, 14), rot: rand(0, 360)
        });
      }
      for (i = 0; i < SPARKLE_COUNT; i++) {
        sparkles.push({ x: rand(10, W - 20), y: rand(60, H * 0.6), size: rand(9, 16), sec: rand(1.5, 3.5) });
      }
      for (i = 0; i < FLOWERS.length; i++) {
        var f = FLOWERS[i];
        flowers.push({ x: (f[0] / 100) * W - 18, stem: f[1], size: f[2], emoji: f[3], sec: f[4], phase: (i % 3) / 3 });
      }
      return { petals: petals, sparkles: sparkles, flowers: flowers };
    }, []);
    return h(View, { pointerEvents: "none", style: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, overflow: "hidden" } },
      data.sparkles.map(function (c, i) { return h(Sparkle, { key: "s" + i, cfg: c }); }),
      data.petals.map(function (c, i) { return h(Petal, { key: "p" + i, cfg: c }); }),
      data.flowers.map(function (c, i) { return h(Flower, { key: "f" + i, cfg: c }); })
    );
  }

  var unpatches = [];
  var CANDIDATES = ["MessagesWrapperConnected", "MessagesConnected", "MessagesWrapper"];

  function toast(msg) {
    try { vendetta.ui.toasts.showToast(msg); } catch (e) {}
  }

  function onLoad() {
    var hooked = null;
    for (var i = 0; i < CANDIDATES.length && !hooked; i++) {
      try {
        var mod = findByName(CANDIDATES[i], false);
        if (mod && typeof mod.default === "function") {
          unpatches.push(after("default", mod, function (args, ret) {
            if (!ret) return ret;
            return h(View, { style: { flex: 1 } }, ret, h(Safe, null, h(Garden, null)));
          }));
          hooked = CANDIDATES[i];
        }
      } catch (e) {}
    }
    toast(hooked ? "Gentle Garden planted \uD83C\uDF38 (reopen a chat)" : "Gentle Garden couldn't find the chat view \u2014 tell Claude");
  }

  function onUnload() {
    unpatches.forEach(function (u) { try { u(); } catch (e) {} });
    unpatches = [];
  }

  var inst = { onLoad: onLoad, onUnload: onUnload };
  return { default: inst, onLoad: onLoad, onUnload: onUnload };
})()
