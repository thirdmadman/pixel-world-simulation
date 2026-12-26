/* eslint-disable no-bitwise */
import { describe, it } from 'vitest';
import { getRandomInt } from '../../../src/app/utils/utils';

type TObject = {
  value: number;
};

export const shuffleArray = <T extends object>(array: Array<T>) => {
  const arrayLength = array.length;

  for (let i = 0; i < arrayLength; i++) {
    const random = getRandomInt(0, arrayLength - 1);

    const temp = array[i];
    array[i] = array[random];
    array[random] = temp;
  }

  return array;
};

export const removePercentageOfIndexesFromArray = <T extends object>(array: Array<T | undefined>, number: number) => {
  const arrayLength = array.length;
  const spareIndexCount = Math.round((arrayLength * number) / 100);

  for (let i = 0; i < spareIndexCount; i++) {
    let randomIndexToFree = getRandomInt(0, arrayLength - 1);

    while (array[randomIndexToFree] === undefined) {
      randomIndexToFree = getRandomInt(0, arrayLength - 1);
    }

    array[randomIndexToFree] = undefined;
  }

  return array;
};

const createSpareArrayOfObjects = (arrayLength: number, sparePercentage: number = 20) => {
  const sourceArray: Array<TObject> = Array.from(Array(arrayLength)).map((el, i) => ({ value: i }));
  const shuffledArray = shuffleArray<TObject>(sourceArray);
  const spareIndexesArray = removePercentageOfIndexesFromArray<TObject>(shuffledArray, sparePercentage);
  return spareIndexesArray;
};

const data = [
  {
    name: '0.1k Array of Obj sum of integers',
    length: 100,
    parameterName: '% spare',
    parameters: [0, 1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 99],
  },
  {
    name: '1k Array of Obj sum of integers',
    length: 1000,
    parameterName: '% spare',
    parameters: [0, 1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 99],
  },
  {
    name: '2k Array of Obj sum of integers',
    length: 2000,
    parameterName: '% spare',
    parameters: [0, 1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 99],
  },
  {
    name: '2.25k Array of Obj sum of integers',
    length: 2250,
    parameterName: '% spare',
    parameters: [0, 1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 99],
  },
  {
    name: '2.5k Array of Obj sum of integers',
    length: 2500,
    parameterName: '% spare',
    parameters: [0, 1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 99],
  },
  {
    name: '10k Array of Obj sum of integers',
    length: 10000,
    parameterName: '% spare',
    parameters: [0, 1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 99],
  },
  {
    name: '100k Array of Obj sum of integers',
    length: 100000,
    parameterName: '% spare',
    parameters: [0, 1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 99],
  },
  {
    name: '1000k Array of Obj sum of integers',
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
      parameters: Array<{ parameter: string; data: Array<TObject | undefined> }>;
    } = {
      name,
      parameters: [],
    };

    for (let j = 0; j < parameters.length; j++) {
      const generatedArray = createSpareArrayOfObjects(length, parameters[j]);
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
              if (currentElement !== undefined) {
                if (counter >= Number.MAX_SAFE_INTEGER - 1) {
                  console.error('counter is bigger than Number.MAX_SAFE_INTEGER');
                }
                counter += currentElement.value;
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
