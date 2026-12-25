// 软件工程复习资料题库（严格按原始文档顺序与内容一字不差摘取，不含题号）
window.QUESTION_BANK = {
  title: '软件工程资料',
  categories: [
    { id: 'single-choice', name: '一、单项选择题', shortName: '单项选择', type: 'choice' },
    { id: 'fill-blank', name: '二、填空题', shortName: '填空题', type: 'fill' },
    { id: 'term-explain', name: '三、名词解释题', shortName: '名词解释', type: 'qa' },
    { id: 'short-answer', name: '四、简答题', shortName: '简答题', type: 'qa' }
  ],
  questions: [
    // ==================== 一、单项选择题 (40题) ====================
    {
      id: 'sc-1',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '面向对象的主要特征除对象惟一性、封装、继承外，还有()',
      options: [
        { key: 'A', text: '多态性' },
        { key: 'B', text: '完整性' },
        { key: 'C', text: '可移植性' },
        { key: 'D', text: '兼容性' }
      ],
      answer: 'A'
    },
    {
      id: 'sc-2',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '项目开发计划是一个()文档。',
      options: [
        { key: 'A', text: '技术性' },
        { key: 'B', text: '管理性' },
        { key: 'C', text: '需求分析' },
        { key: 'D', text: '设计' }
      ],
      answer: 'B'
    },
    {
      id: 'sc-3',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '在变更控制中，()可用来确保由不同用户所执行的并发变更。',
      options: [
        { key: 'A', text: '异步控制' },
        { key: 'B', text: '同步控制' },
        { key: 'C', text: '存取控制' },
        { key: 'D', text: '基线控制' }
      ],
      answer: 'B'
    },
    {
      id: 'sc-4',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '以下不属于设计质量评审对象的是()',
      options: [
        { key: 'A', text: '在需求分析阶段产生的软件需求规格说明' },
        { key: 'B', text: '在需求分析阶段产生的数据需求规格说明' },
        { key: 'C', text: '在软件概要设计阶段产生的软件概要设计说明书' },
        { key: 'D', text: '在软件详细设计阶段产生的软件的功能结构和功能的通用性' }
      ],
      answer: 'D'
    },
    {
      id: 'sc-5',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '根据支持的范围，CASE 工具可分为窄支持、较宽支持和一般支持，则以下解释正确的是()',
      options: [
        { key: 'A', text: '窄支持是指支持特定过程阶段' },
        { key: 'B', text: '较宽支持是指支持过程中特定的任务' },
        { key: 'C', text: '一般支持是指支持覆盖软件过程的全部阶段或大多数阶段' },
        { key: 'D', text: '较宽支持是指支持软件过程的大多数阶段' }
      ],
      answer: 'C'
    },
    {
      id: 'sc-6',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '构造原型时，主要考虑()',
      options: [
        { key: 'A', text: '全部功能' },
        { key: 'B', text: '原型要体现的特征' },
        { key: 'C', text: '全部细节' },
        { key: 'D', text: '全部需求' }
      ],
      answer: 'B'
    },
    {
      id: 'sc-7',
      categoryId: 'single-choice',
      type: 'choice',
      stem: 'Rumbangh 等人提出的对象模型技术 OMT 把分析时收集的信息构造在三类模型中，即对象模型、动态模型和()',
      options: [
        { key: 'A', text: '信息模型' },
        { key: 'B', text: '控制模型' },
        { key: 'C', text: '功能模型' },
        { key: 'D', text: '行为模型' }
      ],
      answer: 'C'
    },
    {
      id: 'sc-8',
      categoryId: 'single-choice',
      type: 'choice',
      stem: 'DFD 中的每个加工至少有()',
      options: [
        { key: 'A', text: '一个输入流或者一个输出流' },
        { key: 'B', text: '一个输入流和一个输出流' },
        { key: 'C', text: '一个输入流' },
        { key: 'D', text: '一个输入流' }
      ],
      answer: 'B'
    },
    {
      id: 'sc-9',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '以下说法错误的是()',
      options: [
        { key: 'A', text: '自顶向上测试的优点是随着上移，驱动模块逐步减少，测试开销小一些' },
        { key: 'B', text: '自顶向上测试的优点是比较容易设计测试用例' },
        { key: 'C', text: '自顶向下测试的优点是是较早地发现高层模块接口、控制等方面的问题' },
        { key: 'D', text: '自顶向下测试的优点是使低层模块的错误能较早发现' }
      ],
      answer: 'D'
    },
    {
      id: 'sc-10',
      categoryId: 'single-choice',
      type: 'choice',
      stem: 'JSP 方法是一种面向()的设计方法。',
      options: [
        { key: 'A', text: '对象' },
        { key: 'B', text: '数据流' },
        { key: 'C', text: '控制结构' },
        { key: 'D', text: '数据结构' }
      ],
      answer: 'D'
    },
    {
      id: 'sc-11',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '在实现阶段要完成的工作之一是单元测试，单元测试要根据在()阶段中的规格说明进行。',
      options: [
        { key: 'A', text: '可行性研究和计划' },
        { key: 'B', text: '需求分析' },
        { key: 'C', text: '概要设计' },
        { key: 'D', text: '详细设计' }
      ],
      answer: 'D'
    },
    {
      id: 'sc-12',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '因果图方法是根据()之间的因果关系来设计测试用例的',
      options: [
        { key: 'A', text: '输入与输出' },
        { key: 'B', text: '设计与实现' },
        { key: 'C', text: '条件与结果' },
        { key: 'D', text: '主程序和子程序' }
      ],
      answer: 'A'
    },
    {
      id: 'sc-13',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '决策树()',
      options: [
        { key: 'A', text: '能用来代替程序流程图' },
        { key: 'B', text: '是程序流程图的辅助手段' },
        { key: 'C', text: '是描述基本加工的逻辑功能的有效工具' },
        { key: 'D', text: 'A 和 B' }
      ],
      answer: 'C'
    },
    {
      id: 'sc-14',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '以下说法错误的是()',
      options: [
        { key: 'A', text: '文档仅仅描述和规定了软件的使用范围及相关的操作命令' },
        { key: 'B', text: '文档也是软件产品的一部分，没有文档的软件就不成为软件' },
        { key: 'C', text: '软件文档的编制在软件开发工作中占有突出的地位和相当大的工作量' },
        { key: 'D', text: '高质量文档对于发挥软件产品的效益有着重要的意义 q' }
      ],
      answer: 'A'
    },
    {
      id: 'sc-15',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '原型化方法是一种()型的设计过程。',
      options: [
        { key: 'A', text: '自外向内' },
        { key: 'B', text: '自顶向下' },
        { key: 'C', text: '自内向外' },
        { key: 'D', text: '自底向下' }
      ],
      answer: 'A'
    },
    {
      id: 'sc-16',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '组成程序设计工作台的工具可能为()\n①语言编译器②结构化编辑器\n③连接器④加载器\n⑤交叉引用⑥静态分析器\n⑦数据字典⑧报告定义和生成工具\n⑨代码生成器',
      options: [
        { key: 'A', text: '①②③④⑤⑥⑦⑧⑨' },
        { key: 'B', text: '①②③④⑤⑥' },
        { key: 'C', text: '①②③④⑧⑨' },
        { key: 'D', text: '③④⑤⑥⑦⑧⑨' }
      ],
      answer: 'B'
    },
    {
      id: 'sc-17',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '在进行软件测试时，首先应当进行单元测试，然后再进行()，最后再进行有效性测试。',
      options: [
        { key: 'A', text: '组合测试' },
        { key: 'B', text: '集成测试' },
        { key: 'C', text: '有效性测试' },
        { key: 'D', text: '确认测试' }
      ],
      answer: 'B'
    },
    {
      id: 'sc-18',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '在程序设计过程中，要为程序调试做好准备，主要体现在以下几个方面()',
      options: [
        { key: 'A', text: '采用模块化、结构化的设计方法设计程序' },
        { key: 'B', text: '编写程序时要为调试提供足够的灵活性' },
        { key: 'C', text: '根据程序调试的需要，选择并安排适当的中间结果输出和必要的断点' },
        { key: 'D', text: '以上全是' }
      ],
      answer: 'D'
    },
    {
      id: 'sc-19',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '基线可作为软件生存期中各开发阶段的一个检查点。当采用的基线发生错误时，可以返回到最近和最恰当的()上。',
      options: [
        { key: 'A', text: '配置项' },
        { key: 'B', text: '程序' },
        { key: 'C', text: '基线' },
        { key: 'D', text: '过程' }
      ],
      answer: 'C'
    },
    {
      id: 'sc-20',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '以下说法错误的是()',
      options: [
        { key: 'A', text: '单元测试指对源程序中每一个程序单元进行测试' },
        { key: 'B', text: '集成测试各模块组装起来，检查各个模块是否正确实现规定的功能' },
        { key: 'C', text: '确认测试主要检查已实现的软件是否满足需求规格说明书中确定了的各种需求' },
        { key: 'D', text: '系统测试指把已确认的软件与其它系统元素结合在一起进行测试' }
      ],
      answer: 'B'
    },
    {
      id: 'sc-21',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '可行性研究的工作结果是()',
      options: [
        { key: 'A', text: '可行性研究的工作结果是()' },
        { key: 'B', text: '确定新项目开发有无必要和可能' },
        { key: 'C', text: '提供当前现存信息系统的概括' },
        { key: 'D', text: '可行性研究报告和系统设计任务书' }
      ],
      answer: 'D'
    },
    {
      id: 'sc-22',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '版本用来定义软件配置项的()',
      options: [
        { key: 'A', text: '演化阶段' },
        { key: 'B', text: '环境' },
        { key: 'C', text: '要求' },
        { key: 'D', text: '软件工程过程' }
      ],
      answer: 'A'
    },
    {
      id: 'sc-23',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '块间的信息可以作“控制信息”用，也可以作为()使用。',
      options: [
        { key: 'A', text: '控制流' },
        { key: 'B', text: '数据结构' },
        { key: 'C', text: '控制结构' },
        { key: 'D', text: '数据' }
      ],
      answer: 'D'
    },
    {
      id: 'sc-24',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '在软件的生存周期中，单元测试是在()阶段完成的。',
      options: [
        { key: 'A', text: '概要设计' },
        { key: 'B', text: '详细设计' },
        { key: 'C', text: '编码' },
        { key: 'D', text: '测试' }
      ],
      answer: 'D'
    },
    {
      id: 'sc-25',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '功能模型中所有的()往往形成一个层次结构。在这个层次结构中一个数据流图的过程可以由下一层数据流图做进一步的说明。',
      options: [
        { key: 'A', text: '数据流图' },
        { key: 'B', text: '概念模型图' },
        { key: 'C', text: '状态迁移图' },
        { key: 'D', text: '事件追踪图' }
      ],
      answer: 'A'
    },
    {
      id: 'sc-26',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '软件产品的生产主要是()',
      options: [
        { key: 'A', text: '生产' },
        { key: 'B', text: '再生产' },
        { key: 'C', text: '开发' },
        { key: 'D', text: '研制' }
      ],
      answer: 'D'
    },
    {
      id: 'sc-27',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '基线是软件生存期中各开发阶段的一个特定点，它可作为一个检查点，当采用的基线发生错误时，我们可以返回到最近和最恰当的()上。',
      options: [
        { key: 'A', text: '配置项' },
        { key: 'B', text: '程序' },
        { key: 'C', text: '基线' },
        { key: 'D', text: '过程' }
      ],
      answer: 'C'
    },
    {
      id: 'sc-28',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '下面说法错误的是()',
      options: [
        { key: 'A', text: '维护申请报告由申请维护的用户填写，软件维护组织内部还要制定一份软件修改报告' },
        { key: 'B', text: '软件修改报告指出的问题之一是：为满足软件问题报告实际要求的工作量' },
        { key: 'C', text: '软件修改报告指出的另外三个问题是：要求修改的性质、优先级和关于修改的事后数据' },
        { key: 'D', text: '提出维护申请报告之后，由用户和软件维护组来评审维护请求' }
      ],
      answer: 'D'
    },
    {
      id: 'sc-29',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '对于原型的作用，以下说法不正确的是()',
      options: [
        { key: 'A', text: '原型为软件系统提供明确的需求说明' },
        { key: 'B', text: '原型可作为新颖设计思想的实现工具及高风险开发的安全因素，证实设计的可行性' },
        { key: 'C', text: '原型模型对开发过程中的问题和错误具有应付变化的机制' },
        { key: 'D', text: '原型模型在用户不愿意参于开发过程的情况下，能充分地鼓励开发者的积极性' }
      ],
      answer: 'D'
    },
    {
      id: 'sc-30',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '对于原型的使用建议，以下说法不正确的是()',
      options: [
        { key: 'A', text: '开发周期很长的项目，能够使用原型' },
        { key: 'B', text: '在系统的使用可能变化较大，不能相对稳定时，能够使用原型' },
        { key: 'C', text: '缺乏开发工具，或对原型的可用工具不了解的时候，能够使用原型' },
        { key: 'D', text: '开发者对系统的某种设计方案的实现无信心或无十分的把握，能够使用原型' }
      ],
      answer: 'C'
    },
    {
      id: 'sc-31',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '软件质量保证即为了确定、达到和()需要的软件质量而进行的所有有计划、有系统的管理活动。',
      options: [
        { key: 'A', text: '测试' },
        { key: 'B', text: '维护' },
        { key: 'C', text: '质量' },
        { key: 'D', text: '效率' }
      ],
      answer: 'B'
    },
    {
      id: 'sc-32',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '结构化设计方法在软件开发中用于()',
      options: [
        { key: 'A', text: '概要设计' },
        { key: 'B', text: '详细设计' },
        { key: 'C', text: '程序设计' },
        { key: 'D', text: '测试用设计' }
      ],
      answer: 'A'
    },
    {
      id: 'sc-33',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '软件工具是指为支持计算机软件的开发、维护、模拟、移植或管理而研制的程序系统，所以软件工具是一个()',
      options: [
        { key: 'A', text: '软件工程' },
        { key: 'B', text: '项目管理工具' },
        { key: 'C', text: '程序系统' },
        { key: 'D', text: '需求分析工具' }
      ],
      answer: 'C'
    },
    {
      id: 'sc-34',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '块间的信息可以作“控制信息”用，也可以作为()使用。',
      options: [
        { key: 'A', text: '控制流' },
        { key: 'B', text: '数据结构' },
        { key: 'C', text: '控制结构' },
        { key: 'D', text: '数据' }
      ],
      answer: 'D'
    },
    {
      id: 'sc-35',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '因果图方法是根据()之间的因果关系来设计测试用例的。',
      options: [
        { key: 'A', text: '输入与输出' },
        { key: 'B', text: '设计与实现' },
        { key: 'C', text: '条件与结果' },
        { key: 'D', text: '主程序和子程序' }
      ],
      answer: 'A'
    },
    {
      id: 'sc-36',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '进行需求分析可使用多种工具，但()是不适用的。',
      options: [
        { key: 'A', text: '数据流图' },
        { key: 'B', text: '判定表' },
        { key: 'C', text: 'PAD 图' },
        { key: 'D', text: '数据词典' }
      ],
      answer: 'C'
    },
    {
      id: 'sc-37',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '支持计算机软件的开发、维护、模拟、移植和管理而研制的程序系统称为()',
      options: [
        { key: 'A', text: '软件工具' },
        { key: 'B', text: '软件环境' },
        { key: 'C', text: '软件过程' },
        { key: 'D', text: '软件模型' }
      ],
      answer: 'A'
    },
    {
      id: 'sc-38',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '年利率为i，现存入P元，不计复利，n年后本金利息为 ()',
      options: [
        { key: 'A', text: 'P×(1+i)n' },
        { key: 'B', text: 'P×(1+in)' },
        { key: 'C', text: 'P×(1+i×n)' },
        { key: 'D', text: 'P×(1+i)×n' }
      ],
      answer: 'C'
    },
    {
      id: 'sc-39',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '软件测试中，白盒法是通过分析程序的()来设计测试用例的。',
      options: [
        { key: 'A', text: '应用范围' },
        { key: 'B', text: '内部逻辑' },
        { key: 'C', text: '功能' },
        { key: 'D', text: '输入数据' }
      ],
      answer: 'B'
    },
    {
      id: 'sc-40',
      categoryId: 'single-choice',
      type: 'choice',
      stem: '对于详细设计，下面说法错误的是()',
      options: [
        { key: 'A', text: '详细设计是具体地编写程序' },
        { key: 'B', text: '详细设计是细化成很容易地从中产生程序的图纸' },
        { key: 'C', text: '详细设计的结果基本决定了最终程序的质量' },
        { key: 'D', text: '详细设计中采用的典型方法是结构化程序设计方法' }
      ],
      answer: 'A'
    },

    // ==================== 二、填空题 (20题) ====================
    {
      id: 'fb-1',
      categoryId: 'fill-blank',
      type: 'fill',
      segments: [
        '可行性研究需要从以下三个方面分析研究每种解决方法的可行性：技术可行性、经济可行性、',
        '。'
      ],
      blanks: ['社会可行性']
    },
    {
      id: 'fb-2',
      categoryId: 'fill-blank',
      type: 'fill',
      segments: [
        'IDEF 图是一种',
        '模型，表示系统功能的图形称为',
        '图形，连方框上的箭头有四种类型，它们分别是',
        '、',
        '、',
        '、',
        '。'
      ],
      blanks: ['功能', '活动', '输入', '输出', '控制', '机制']
    },
    {
      id: 'fb-3',
      categoryId: 'fill-blank',
      type: 'fill',
      segments: [
        '软件项目计划是',
        '阶段的结果产品。但由于可行性研究是在高层次进行系统分析，未能考虑软件系统开发的细节情总，因此软件项目计划一般',
        '在阶段完成后才定稿的。'
      ],
      blanks: ['可行性研究', '需求分析']
    },
    {
      id: 'fb-4',
      categoryId: 'fill-blank',
      type: 'fill',
      segments: [
        '黑盒测试是功能测试，因此设计测试用例时，需要研究',
        '和',
        '中有关程序功能或输入、输出之间的关系等信息，从而与测试后的结果进行分析比较。'
      ],
      blanks: ['需求规格说明', '概要设计说明']
    },
    {
      id: 'fb-5',
      categoryId: 'fill-blank',
      type: 'fill',
      segments: [
        '在需求分析阶段要进行以下几方面的工作：问题识别、',
        '、编写文档。'
      ],
      blanks: ['分析与综合、导出软件的逻辑模型']
    },
    {
      id: 'fb-6',
      categoryId: 'fill-blank',
      type: 'fill',
      segments: [
        '程序设计语言的',
        '指语言的联想性。在编码过程中，由语句组成模块，由模块组装成系统结构，并在组装过程中实现模块的高内聚，低耦合，使',
        '得到加强。'
      ],
      blanks: ['局部性', '局部性']
    },
    {
      id: 'fb-7',
      categoryId: 'fill-blank',
      type: 'fill',
      segments: [
        '维护的副作用有编码副作用、',
        '、文档副作用三种。'
      ],
      blanks: ['数据副作用']
    },
    {
      id: 'fb-8',
      categoryId: 'fill-blank',
      type: 'fill',
      segments: [
        '软件开发环境的主要目标是提高',
        '、',
        '和降低软件成本。'
      ],
      blanks: ['软件开发的生产率', '改善软件质量']
    },
    {
      id: 'fb-9',
      categoryId: 'fill-blank',
      type: 'fill',
      segments: [
        '独立路径是指包括一组以前没有处理的',
        '的一条路径。从程序图来看，一条独立路径是至少包含有一条',
        '的边的路径。'
      ],
      blanks: ['语句或条件', '在其他独立路径中未有过']
    },
    {
      id: 'fb-10',
      categoryId: 'fill-blank',
      type: 'fill',
      segments: [
        '为了较完整地描述用户对系统的需求，DFD 应与数据库中的',
        '图结合起来。'
      ],
      blanks: ['ER']
    },
    {
      id: 'fb-11',
      categoryId: 'fill-blank',
      type: 'fill',
      segments: [
        '程序设计时代的生产方式是',
        '，程序系统时代的生产方式是',
        '，软件工程时代的生产方式是',
        '。'
      ],
      blanks: ['个体手工', '作坊式小团体', '工程化']
    },
    {
      id: 'fb-12',
      categoryId: 'fill-blank',
      type: 'fill',
      segments: [
        '可行性研究的目的不是去开发一个软件项目，而是研究这个软件项目是否',
        '，',
        '。'
      ],
      blanks: ['值得开发', '其中的问题能否解决']
    },
    {
      id: 'fb-13',
      categoryId: 'fill-blank',
      type: 'fill',
      segments: [
        '结构化设计以',
        '为基础映射成软件结构。'
      ],
      blanks: ['数据流']
    },
    {
      id: 'fb-14',
      categoryId: 'fill-blank',
      type: 'fill',
      segments: [
        '产品管理包括',
        '和',
        '。'
      ],
      blanks: ['版本管理', '配置管理']
    },
    {
      id: 'fb-15',
      categoryId: 'fill-blank',
      type: 'fill',
      segments: [
        '在 CASE 集成中，',
        '集成支持工作台或环境中一个工具对系统中其他工具的访问。',
        '集成意指 CASE 系统嵌入了关于过程活动、阶段、约束和支持这些活动所需的工具的知识。'
      ],
      blanks: ['控制', '过程']
    },
    {
      id: 'fb-16',
      categoryId: 'fill-blank',
      type: 'fill',
      segments: [
        '数据流图中的箭头表示',
        '。'
      ],
      blanks: ['数据流']
    },
    {
      id: 'fb-17',
      categoryId: 'fill-blank',
      type: 'fill',
      segments: [
        '桩模块是用来代替被测试模块',
        '，它的作用是',
        '的信息。'
      ],
      blanks: ['所调用的模块', '返回被测模块所需']
    },
    {
      id: 'fb-18',
      categoryId: 'fill-blank',
      type: 'fill',
      segments: [
        '成本效益分析的目的是从',
        '角度评价开发一个',
        '是否可行。'
      ],
      blanks: ['经济', '软件项目']
    },
    {
      id: 'fb-19',
      categoryId: 'fill-blank',
      type: 'fill',
      segments: [
        '开发过程依序包括',
        '、',
        '、',
        '、',
        '、软件安装和',
        '等活动。'
      ],
      blanks: ['需求分析', '设计', '编码', '集成', '验收']
    },
    {
      id: 'fb-20',
      categoryId: 'fill-blank',
      type: 'fill',
      segments: [
        '由于运用原型的目的和方式不同，在使用原型时可采取的策略有策略',
        '和',
        '策略。'
      ],
      blanks: ['抛弃', '附加']
    },

    // ==================== 三、名词解释题 (10题) ====================
    {
      id: 'te-1',
      categoryId: 'term-explain',
      type: 'qa',
      stem: '静态测试',
      answer: '静态测试指被测试程序不在机器上运行，而是采用人工检测和计算机辅助静态分析的手段对程序进行检测。'
    },
    {
      id: 'te-2',
      categoryId: 'term-explain',
      type: 'qa',
      stem: '条件组合覆盖',
      answer: '指设计足够的测试用例，使得每个判定表达式中条件的各种可能的值的组合都至少出现一次：条件组合覆盖是比较强的覆盖标准。'
    },
    {
      id: 'te-3',
      categoryId: 'term-explain',
      type: 'qa',
      stem: '软件工程环境',
      answer: '软件工程环境是一组方法、过程及计算机程序(计算机化的工具)的整体化构件，它支持从需求定义、程序生成直到维护的整个软件生存期。'
    },
    {
      id: 'te-4',
      categoryId: 'term-explain',
      type: 'qa',
      stem: '系统设计说明书',
      answer: '系统设计说明书是从系统总体的角度出发对系统建设中各主要技术方面的设计进行说明，是系统设计阶段的产物，其着重点在于阐述系统设计的指导思想以及所采用的技术路线和方法，编写系统设计说明书将为后续的系统开发工作从技术和指导思想上提供必要的保证。'
    },
    {
      id: 'te-5',
      categoryId: 'term-explain',
      type: 'qa',
      stem: '瀑布模型',
      answer: '瀑布模型是将软件生存各个活动规定为依线性顺序连接的若干阶段的模型。它包括可行性分析、项目开发计划、需求分析、概要设计、详细设计、编码、测试和维护。它规定了由前至后、相互衔接的固定次序，如同瀑布流水，逐级下落。'
    },
    {
      id: 'te-6',
      categoryId: 'term-explain',
      type: 'qa',
      stem: '信息隐蔽',
      answer: '信息隐蔽指在设计和确定模块时，使得一个模块内包含的信息(过程或数据)，对于不需要这些信息的其它模块来说，是不能访问的。'
    },
    {
      id: 'te-7',
      categoryId: 'term-explain',
      type: 'qa',
      stem: '原型',
      answer: '原型是指模拟某种产品的原型模型。软件开发中的原型是软件的一个早期可运行的版本，它反映了最终系统的重要特征。'
    },
    {
      id: 'te-8',
      categoryId: 'term-explain',
      type: 'qa',
      stem: '事件',
      answer: '事件是指定时刻发生的某件事情。它是某事情发生的信号，它没有持续时间，它是一种相对性的快速事件。'
    },
    {
      id: 'te-9',
      categoryId: 'term-explain',
      type: 'qa',
      stem: '模块',
      answer: '模块在程序中是数据说明、可执行语句等程序对象的集合，或者是单独命名和编址的元素，如高级语言中的过程、函数、子程序等等。'
    },
    {
      id: 'te-10',
      categoryId: 'term-explain',
      type: 'qa',
      stem: '多态性',
      answer: '指相同的操作或函数、过程可作用于多种类型的对象上并获得不同结果。不同的对象，收到同一消息可以产生不同的结果，这种现象称为多态性。'
    },

    // ==================== 四、简答题 (6题) ====================
    {
      id: 'sa-1',
      categoryId: 'short-answer',
      type: 'qa',
      stem: '详细设计的基本任务是什么?有哪几种描述方法?',
      answer: '详细设计是软件设计的第二阶段，其基本任务有：\n(1)为每个模块进行详细的算法设计。\n(2)为模块内的数据结构进行设计。\n(3)对数据库进行物理设计，即确定数据库的物理结构。\n(4)其它设计。根据软件系统类型，还可能要进行代码设计、输入/输出格式设计、人机对话设计。\n(5)编写详细设计说明书。\n(6)评审。\n详细描述处理过程常用三种工具：图形、表格和语言。如结构化程序流程图、盒图和问题分析图。IPO 图也是详细设计的主要工具之一。表格工具如判定表可作为详细设计中描述逻辑条件复杂的算法。过程设计语言(PDL)是一种用于描述模块算法设计和处理细节的语言工具。'
    },
    {
      id: 'sa-2',
      categoryId: 'short-answer',
      type: 'qa',
      stem: '什么是 CASE?CASE 工具有哪些分类?',
      answer: 'CASE 是一组工具和方法的集合，可以辅助软件开发生命周期各阶段进行软件开发。从学术研究角度讲，CASE 是多年来在软件开发管理、软件开发方法、软件开发环境和软件工具等方面研究和发展的产物。CASE 把软件开发技术、软件工具和软件开发方法集成到一个统一而一致的框架中，并且吸引了 CAD(计算机辅助设计)、软件工程、操作系统、数据库、网络和许多其它计算机领域的原理和技术。因而，CASE 领域是一个应用集成和综合的领域。从产业角度讲，CASE 是种类繁多的软件开发和系统集成的产品及软件工具的集合。\nCASE 分类\n(1)CASE 技术种类 CASE 系统所涉及到的技术有两类：一类是支持软件开发过程本身的技术；另一类是支持软件开发过程管理的技术。从 CASE 系统产生方式来看，还有一种特殊的 CASE 技术，即元——CASE 技术。它是生成 CASE 系统的生成器所采用的技术。该生成器可用来创建支持软件开发过程活动及过程管理的 CASE 系统。\n(2)CASE 工具的分类对 CASE 工具分类的标准可分为：\n①功能。功能是对软件进行分类的最常用的标准。\n②支持的过程。根据支持的过程，工具可分为设计工具、编程工具、维护工具等。\n③支持的范围。根据支持的范围，可分为窄支持、较宽支持和一般支持工具。'
    },
    {
      id: 'sa-3',
      categoryId: 'short-answer',
      type: 'qa',
      stem: '说明容错软件的定义与容错的一般方法。',
      answer: '归纳容错软件的定义，有以下四种：\n(1)规定功能的软件，在一定程度上对自身错误的作用(软件错误)具有屏蔽能力，则称此软件为具有容错功能的软件，即容错软件。\n(2)规定功能的软件，在一定程度上能从错误状态自动恢复到正常状态，则称之为容错软件。\n(3)规定功能的软件，在因错误而发生错误时，仍然能在一定程度上完成预期的功能，则把该软件称为容错软件。\n(4)规定功能的软件，在一定程度上具有容错能力，则称之为容错软件。\n实现容错技术的主要手段是冗余。通常冗余技术分为四类。\n(1)结构冗余。结构冗余是通常用的冗余技术。按其工作方式，它分为静态、动态和混合冗余三种。\n(2)信息冗余。为检查或纠正信息在运算或传输中的错误须外加一部分信息，这种现象称为信息冗余。\n(3)时间冗余。是指以重复执行指令(指令复执)或程序(程序复算)来消除瞬时错误带来的影响。\n(4)冗余附加技术。是指为实现上述冗余技术所需的资源和技术。包括程序、指令、数据、存放和调动它们的空间和通道等。'
    },
    {
      id: 'sa-4',
      categoryId: 'short-answer',
      type: 'qa',
      stem: '软件质量与软件质量保证的含义是什么?（软件是数字基础设施的重要组成部分，保障软件质量是软件工程师的重要使命。请说明软件质量与软件质量保证的含义，并谈谈对应的工程伦理要求。）',
      answer: '从实际应用来说，软件质量定义为：\n(1)与所确定的功能和性能需求的一致性。\n(2)与所成文的开发标准一致性。\n(3)与所有专业开发的软件所期望的隐含特性的一致性。\n软件的质量保证就是向用户及社会提供满意的高质量的产品，确保软件产品从诞生到消亡为止的所有阶段的质量的活动，即确定、达到和维护需要的软件质量而进行的所有有计划、有系统的管理活动。'
    },
    {
      id: 'sa-5',
      categoryId: 'short-answer',
      type: 'qa',
      stem: '采用黑盒技术设计测试用例有哪几种方法?这些方法各有什么特点?（软件测试是守住软件质量安全的重要防线。采用黑盒技术设计测试用例有哪几种方法？这些方法各有什么特点？结合工程实践谈谈测试人员应当秉持的职业素养。）',
      answer: '(1)等价类划分。等价类划分是将输入数据域按有效的或无效的(也称合理的或不合理的)划分成若干个等价类，测试每个等价类的代表值就等于对该类其它值的测试。\n(2)边界值分析。该方法是将测试边界情况作为重点目标，选取正好等于、刚刚大于或刚刚小于边界值的测试数据。\n(3)错误推测。错误推测法没有确定的步骤，凭经验进行。它的基本思想是列出程序中可能发生错误的情况，根据这些情况选择测试用例。\n(4)因果图。因果图能有效地检测输入条件的各种组合可能会引起的错误。因果图的基本原理是通过画因果图，把用自然语言描述的功能说明转换为判定表，最后为判定表的每一列设计一个测试用例。'
    },
    {
      id: 'sa-6',
      categoryId: 'short-answer',
      type: 'qa',
      stem: '简述 Gantt 图的功能及不足。',
      answer: 'Gantt 图常用水平线段来描述把任务分解成子任务，以及每个子任务的进度安排，动态反映软件开发进度情况。该图可以：\n(1)表示任务分解成子任务情况。\n(2)表示每个任务的开始时间和完成时间，线段的长度表示子任务完成所需要的时间。\n(3)表示子任务之间的并行和串行关系。\nGantt 图只能表示任务之间的并行与串行的关系，难以反映多个任务之间存在的复杂关系，不能直观表示任务之间相互依赖制约关系，以及哪些任务是关键子任务等信息，因此仅仅用 Gantt 图作为进度的安排是不够的。'
    }
  ]
};
