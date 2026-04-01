export const exampleQuestions = [
  "我要不要离职去做副业",
  "我要不要和他分手",
  "我该继续这个项目还是及时止损",
  "我要不要花 3 万报这个课"
];

export const guidedStarters = [
  {
    id: "between_two_options",
    label: "我卡在两个选择之间",
    template: "我在【选项 A】和【选项 B】之间犹豫，因为我最怕【选错后的后果】。"
  },
  {
    id: "should_act_now",
    label: "我知道问题，但不知道该不该行动",
    template: "我大概知道自己想做什么，但我不确定现在行动是不是太早，因为我担心【风险】。"
  },
  {
    id: "emotionally_overloaded",
    label: "我情绪很重，判断不清",
    template: "这件事让我很乱。我最难受的是【情绪/压力】，我怕自己现在判断不准。"
  }
] as const;

export const rotatingPlaceholders = [
  "我在【A / B】之间犹豫，因为我最怕【后果】。",
  "我知道问题，但不知道现在该不该行动，因为我担心【风险】。",
  "我其实已经有答案了，但我一直拖着不敢动，因为【原因】。",
  "这件事让我很乱，我最怕的是【失去什么】。"
];

export const promiseBullets = [
  "不会问一堆废话",
  "不会给模糊建议",
  "3 分钟内给清晰倾向"
];
