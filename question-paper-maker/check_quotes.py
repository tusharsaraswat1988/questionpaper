with open('src/screens/QuestionReviewScreen.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

backtick_count = content.count('`')
print('Backtick count:', backtick_count)

single_quote_count = content.count("'")
print('Single quote count:', single_quote_count)

double_quote_count = content.count('"')
print('Double quote count:', double_quote_count)