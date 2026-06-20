function roundMoneyCeil(value) {
  return Math.ceil(Math.round(value * 1e9) / 1e7) / 100;
}

const testCases = [
  5.17,
  5.166666666666667,
  5.1600000001,
  5.160001,
  5.14,
  22 / 6,
  310 / 6,
];

testCases.forEach((val) => {
  console.log(`Value: ${val} -> Ceil Round: ${roundMoneyCeil(val)}`);
});
