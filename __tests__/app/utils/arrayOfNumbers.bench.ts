/* eslint-disable no-bitwise */
import { describe, it } from 'vitest';
import { getRandomInt } from '../../../src/app/utils/utils';

export const shuffleArrayOfNumbers = (array: number[]) => {
  const arrayLength = array.length;
  for (let i = 0; i < arrayLength; i++) {
    const random = getRandomInt(0, arrayLength - 1);
    const temp = array[i];
    array[i] = array[random];
    array[random] = temp;
  }
  return array;
};

export const removePercentageOfIndexesFromArray = (array: Array<number | undefined>, number: number) => {
  const arrayLength = array.length;
  const spareIndexCount = Math.round((arrayLength * number) / 100);
  for (let i = 0; i < spareIndexCount; i++) {
    let spareIndex = getRandomInt(0, arrayLength - 1);
    while (array[spareIndex] === undefined) {
      spareIndex = getRandomInt(0, arrayLength - 1);
    }
    array[spareIndex] = undefined;
  }
  return array;
};

const createSpareArrayOfNumbers = (arrayLength: number, sparePercentage: number = 20) => {
  const shuffledArray = shuffleArrayOfNumbers(Array.from(Array(arrayLength)).map((el, i) => i));
  const spareIndexesArray = removePercentageOfIndexesFromArray(shuffledArray, sparePercentage);

  const resultArray = [];

  let lastNotEmptyIndex = -1;

  for (let i = 0; i < arrayLength; i++) {
    resultArray[i] = null;
  }

  for (let i = 0; i < arrayLength; i++) {
    const spareIndex = spareIndexesArray[i];
    if (spareIndex === undefined) {
      // eslint-disable-next-line no-continue
      continue;
    }
    lastNotEmptyIndex = spareIndex;
    // resultArray[spareIndex] = { d: spareIndex };
    resultArray[spareIndex] = spareIndex;
  }

  if (resultArray[arrayLength - 1] === undefined) {
    // resultArray[arrayLength - 1] = { d: lastNotEmptyIndex };
    resultArray[arrayLength - 1] = lastNotEmptyIndex;
    resultArray[lastNotEmptyIndex] = undefined;
  }

  return resultArray;
};

const data = [
  {
    name: '0.1k Array sum of integers',
    length: 100,
    parameterName: '% spare',
    parameters: [0, 1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 99],
  },
  {
    name: '1k Array sum of integers',
    length: 1000,
    parameterName: '% spare',
    parameters: [0, 1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 99],
  },
  {
    name: '2k Array sum of integers',
    length: 2000,
    parameterName: '% spare',
    parameters: [0, 1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 99],
  },
  {
    name: '2.25k Array sum of integers',
    length: 2250,
    parameterName: '% spare',
    parameters: [0, 1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 99],
  },
  {
    name: '2.5k Array sum of integers',
    length: 2500,
    parameterName: '% spare',
    parameters: [0, 1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 99],
  },
  {
    name: '10k Array sum of integers',
    length: 10000,
    parameterName: '% spare',
    parameters: [0, 1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 99],
  },
  {
    name: '100k Array sum of integers',
    length: 100000,
    parameterName: '% spare',
    parameters: [0, 1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 99],
  },
  {
    name: '1000k Array sum of integers',
    length: 1000000,
    parameterName: '% spare',
    parameters: [0, 1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 99],
  },
];

const generateDataSet = (array: typeof data) => {
  const result = [];

  for (let i = 0; i < array.length; i++) {
    const {
      name, length, parameterName, parameters,
    } = array[i];
    const testObj: {
      name: string;
      // parameters: Array<{ parameter: string; data: Array<{ d: number } | undefined | null> }>;
      parameters: Array<{ parameter: string; data: Array<number | undefined | null> }>;
    } = {
      name,
      parameters: [],
    };
    for (let j = 0; j < parameters.length; j++) {
      const generatedArray = createSpareArrayOfNumbers(length, parameters[j]);
      testObj.parameters.push({
        parameter: `${parameters[j]} ${parameterName}`,
        data: generatedArray,
      });
    }
    result.push(testObj);
  }
  return result;
};

const benchDataSet = (dataset: ReturnType<typeof generateDataSet>) => {
  for (let i = 0; i < dataset.length; i++) {
    const { name, parameters } = dataset[i];
    describe(name, () => {
      for (let j = parameters.length - 1; j >= 0; j--) {
        const { parameter, data: array } = parameters[j];
        it(parameter, async ({ bench }) => {
          await bench(parameter, () => {
            let counter = 0;
            for (let index = 0; index < array.length; index++) {
              const currentElement = array[index];
              // if (currentElement !== undefined && currentElement !== null && currentElement.d !== 0) {
              //   counter += currentElement.d;
              // }
              if (currentElement !== undefined && currentElement !== null && currentElement !== 0) {
                if (counter >= Number.MAX_SAFE_INTEGER - 1) {
                  console.error('counter is bigger than Number.MAX_SAFE_INTEGER');
                }
                counter += currentElement;
              }
            }
            if (counter < 0) {
              throw new Error('Error: Empty Array');
            }
          }).run();
        });
      }
    });
  }
};
const dataset = generateDataSet(data);

benchDataSet(dataset);
