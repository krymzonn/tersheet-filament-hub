// Filaments display names. Replay keys and generation seeds stay separate.
window.filamentModels=Object.freeze({
  stock:"I2m-stock", eblap:"Ters-Blap", v5:"Ters-5pass", v5dpo2:"Ters-5passD2"
});
window.runLabel=key=>{
  const [arm,seed]=key.split("_s");
  return `${window.filamentModels[arm]} · s${seed}`;
};
