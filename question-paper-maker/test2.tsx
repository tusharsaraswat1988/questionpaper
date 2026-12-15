import { useState } from 'react';

interface Props {
  value: string;
}

export function TestComponent() {
  const [value, setValue] = useState('');

  const handleClick = () => {
    setValue('test');
  };

  if (value) {
    return (
      <div>
        <button onClick={handleClick}>Click</button>
      </div>
    );
  }

  return (
    <div>
      <button onClick={handleClick}>Click</button>
    </div>
  );
}