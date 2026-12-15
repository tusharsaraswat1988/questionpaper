const handleAddOption = (questionId: string) => {
    setSections(
      sections.map((section) => ({
        ...section,
        questions: section.questions.map((q) => {
          if (q.id !== questionId) return q;
          const options = q.options || [];
          const newOption = {
            id: 'test',
            label: 'A',
            text: '',
          };
          return { ...q, options: [...options, newOption] };
        }),
      }))
    );
};