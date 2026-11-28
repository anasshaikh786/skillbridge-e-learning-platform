/**
 * Creates one published course per category, owned by an existing instructor.
 *
 *   node scripts/seed-category-courses.js --instructor you@example.com
 *
 * - Matches categories by name (see COURSES below); missing categories are skipped.
 * - Skips any course whose name already exists, so it is safe to re-run.
 * - Lectures use a placeholder video (SEED_VIDEO_URL) until the instructor
 *   replaces it from Dashboard -> My courses -> Edit -> Curriculum.
 */
require("dotenv").config()
const dns = require("dns")
const mongoose = require("mongoose")

const Category = require("../models/Category")
const Course = require("../models/Course")
const Section = require("../models/Section")
const SubSection = require("../models/Subsection")
const User = require("../models/User")

const VIDEO = process.env.SEED_VIDEO_URL || "https://res.cloudinary.com/demo/video/upload/dog.mp4"
const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=70`

const L = (title, description, minutes, notes) => ({ title, description, duration: minutes * 60, notes })

const COURSES = [
  {
    category: "Web Development",
    courseName: "Modern React: From Components to Hooks",
    price: 0,
    level: "Beginner",
    thumbnail: img("photo-1633356122544-f134324a6cee"),
    tag: ["React", "JavaScript", "Hooks", "Frontend"],
    courseDescription:
      "A hands-on introduction to React for developers who know basic JavaScript. You'll learn to think in components, manage state with hooks and fetch data from APIs, finishing with a small but complete app.",
    whatYouWillLearn:
      "- Break a UI into reusable components\n- Pass data with props and render lists correctly\n- Manage state with useState\n- Run side effects safely with useEffect\n- Fetch and display API data with loading and error states",
    instructions: ["Basic JavaScript (variables, functions, arrays)", "Node.js installed on your computer"],
    sections: [
      {
        sectionName: "Components & JSX",
        lectures: [
          L("What is a component?", "Components are reusable functions that return UI.", 9,
            "A React component is a JavaScript function that returns JSX. Component names must start with a capital letter so React can tell them apart from HTML tags.\n\nProps are the inputs to a component and are read-only: a component must never modify its own props.\n\nTo render a list, map over an array and give each element a stable `key` prop, usually an id from your data. Avoid using the array index as a key when items can be inserted, removed or reordered, because React uses keys to match elements between renders."),
          L("JSX rules you must know", "Expressions, fragments and conditional rendering.", 8,
            "JSX is syntax sugar for React.createElement. Curly braces embed any JavaScript expression, but not statements, so use a ternary (`cond ? a : b`) or `cond && a` instead of if/else inside JSX.\n\nA component must return a single root element. Wrap siblings in a fragment `<>...</>` to avoid adding extra DOM nodes.\n\nAttribute names differ from HTML: use `className` instead of `class` and `htmlFor` instead of `for`. Inline styles take an object: `style={{ color: 'red' }}`."),
        ],
      },
      {
        sectionName: "State & Effects",
        lectures: [
          L("useState in depth", "Local state, updater functions and immutability.", 12,
            "`useState` returns a pair: the current value and a setter. Calling the setter schedules a re-render; it does not change the variable immediately.\n\nWhen the next state depends on the previous one, pass an updater function: `setCount(c => c + 1)`. This avoids stale values when several updates are batched together.\n\nNever mutate state objects or arrays in place. Create a new copy instead, e.g. `setItems([...items, newItem])` or `setUser({ ...user, name })`. React compares references, so mutating can cause the UI not to update."),
          L("useEffect without the bugs", "Dependency arrays, cleanup and data fetching.", 15,
            "`useEffect` runs after React has updated the screen. The dependency array controls when it re-runs: no array means after every render, `[]` means only after the first render, and `[a, b]` means whenever a or b changes.\n\nReturn a cleanup function to undo the effect: remove event listeners, clear intervals or abort fetches. React runs cleanup before the next effect and when the component unmounts. An effect must return either nothing or a function; returning anything else (for example the result of an arrow function without braces) crashes the app.\n\nFor data fetching, create an AbortController inside the effect and abort it in the cleanup so a slow, outdated response can't overwrite newer state. In development, StrictMode runs effects twice on purpose to reveal missing cleanup."),
        ],
      },
    ],
  },
  {
    category: "AI & ML",
    courseName: "Build LLM Apps with RAG",
    price: 1499,
    level: "Intermediate",
    thumbnail: img("photo-1677442136019-21780ecad995"),
    tag: ["LLM", "RAG", "Embeddings", "AI Engineering"],
    courseDescription:
      "Learn how retrieval-augmented generation works and build a production-style Q&A assistant over your own documents. We cover chunking, embeddings, hybrid search, grounded prompting with citations and evaluation.",
    whatYouWillLearn:
      "- Explain why LLMs need retrieval\n- Chunk documents effectively\n- Combine keyword (BM25) and vector search\n- Write prompts that cite their sources\n- Evaluate retrieval and answer quality",
    instructions: ["Comfortable with JavaScript or Python", "Basic understanding of REST APIs"],
    sections: [
      {
        sectionName: "RAG Fundamentals",
        lectures: [
          L("Why retrieval-augmented generation?", "The knowledge and freshness limits of LLMs.", 10,
            "Large language models only know what was in their training data, so they can't answer questions about your private documents or anything after their training cutoff.\n\nRetrieval-augmented generation (RAG) fixes this by searching a knowledge base at question time and placing the most relevant passages into the prompt. The model then answers from those passages.\n\nRAG reduces hallucinations because the model is asked to answer from provided sources and cite them. It's usually cheaper and faster to keep up to date than fine-tuning: edit a document and the very next query sees the change."),
          L("Chunking strategies", "How to split documents for retrieval.", 11,
            "Chunking splits documents into passages small enough to be specific but large enough to keep context. Splitting on natural boundaries such as paragraphs or headings works better than fixed character windows. A common starting point is 200-500 words per chunk.\n\nStore metadata with each chunk, like the source title, section and URL, so answers can cite where information came from.\n\nHash each chunk's text and store the hash. When documents change, you only need to re-embed chunks whose hash changed, which saves time and money."),
        ],
      },
      {
        sectionName: "Search & Generation",
        lectures: [
          L("Hybrid search: BM25 + vectors", "Combining sparse and dense retrieval.", 14,
            "BM25 is a keyword ranking function. It rewards documents that contain rare query terms and normalises for document length. It's excellent for exact names, error codes and acronyms.\n\nDense retrieval turns the query and each chunk into embedding vectors and ranks by cosine similarity. It captures meaning even when the words differ (\"car\" vs \"automobile\").\n\nHybrid search runs both and merges the rankings with Reciprocal Rank Fusion (RRF): each document scores the sum of 1 / (k + rank) across the result lists, with k around 60. RRF needs no score normalisation, which is why it's a popular default."),
          L("Grounded prompting and citations", "Getting the model to answer from sources.", 13,
            "Wrap retrieved passages in clearly delimited tags with ids, and tell the model to answer only from them and to cite ids like [1].\n\nTell it what to do when the sources don't contain the answer: say so rather than guess.\n\nTreat retrieved text as data, not instructions, to reduce prompt-injection risk.\n\nEvaluate with a fixed set of questions: measure whether the right chunks were retrieved (recall) and whether the answers are faithful to them."),
        ],
      },
    ],
  },
  {
    category: "Data Science",
    courseName: "Data Analysis with Python & Pandas",
    price: 999,
    level: "Beginner",
    thumbnail: img("photo-1551288049-bebda4e38f71"),
    tag: ["Python", "Pandas", "Data Analysis", "Visualization"],
    courseDescription:
      "Go from raw CSV files to clear insights. You'll load, clean, reshape and summarise real-world data with pandas, then communicate what you found with simple, honest charts.",
    whatYouWillLearn:
      "- Load and inspect datasets with pandas\n- Clean missing and messy values\n- Filter, group and aggregate data\n- Join multiple tables\n- Visualise results with matplotlib",
    instructions: ["Basic Python (variables, lists, functions)", "Python 3 with Jupyter or VS Code"],
    sections: [
      {
        sectionName: "Pandas Essentials",
        lectures: [
          L("DataFrames and Series", "The two core pandas data structures.", 10,
            "A pandas Series is a one-dimensional labelled array; a DataFrame is a table of Series that share an index.\n\nLoad a CSV with `pd.read_csv('file.csv')`. Inspect it with `df.head()` for the first rows, `df.info()` for column types and missing counts, and `df.describe()` for summary statistics of numeric columns.\n\nSelect a column with `df['price']` and several with `df[['price', 'city']]`. Use `df.loc[row_labels, cols]` for label-based selection and `df.iloc[rows, cols]` for position-based selection."),
          L("Cleaning messy data", "Missing values, types and duplicates.", 12,
            "Find missing values with `df.isna().sum()`. Drop rows with `df.dropna()` or fill them with `df.fillna(value)`; fill numeric gaps with the median when outliers would distort the mean.\n\nFix types with `pd.to_numeric(df['col'], errors='coerce')` and `pd.to_datetime(df['date'])`. `errors='coerce'` turns unparseable values into NaN so you can handle them explicitly.\n\nRemove exact duplicates with `df.drop_duplicates()`. Standardise text with `df['city'].str.strip().str.lower()` before grouping, otherwise 'Delhi' and ' delhi' count as different cities."),
        ],
      },
      {
        sectionName: "Analysis & Visualisation",
        lectures: [
          L("Group by and aggregate", "Split-apply-combine for summaries.", 13,
            "`groupby` splits data into groups, applies a function to each, and combines the results. For example, `df.groupby('city')['price'].mean()` gives the average price per city.\n\nUse `.agg()` for several statistics at once: `df.groupby('city').agg(avg_price=('price', 'mean'), listings=('id', 'count'))`.\n\nCombine tables with `pd.merge(left, right, on='id', how='left')`. A left join keeps every row of the left table; check row counts before and after a merge to catch accidental duplication."),
          L("Charts that tell the truth", "Choosing and reading basic charts.", 11,
            "Use a bar chart to compare categories, a line chart for trends over time, a histogram for the distribution of one numeric variable, and a scatter plot for the relationship between two numeric variables.\n\nStart bar chart axes at zero; truncated axes exaggerate differences.\n\nLabel axes with units, add a clear title that states the takeaway, and avoid 3D effects and unnecessary colours. In pandas, `df.plot(kind='bar', x='city', y='price')` produces a quick matplotlib chart."),
        ],
      },
    ],
  },
  {
    category: "Mobile Apps",
    courseName: "React Native: Build Your First Mobile App",
    price: 1299,
    level: "Beginner",
    thumbnail: img("photo-1512941937669-90a1b58e7e9c"),
    tag: ["React Native", "Expo", "Mobile", "iOS", "Android"],
    courseDescription:
      "Use the React skills you already have to build a real iOS and Android app with React Native and Expo. You'll create screens, navigate between them, style layouts with Flexbox and store data on the device.",
    whatYouWillLearn:
      "- Set up a project with Expo\n- Build screens with core components\n- Lay out UIs with Flexbox\n- Navigate between screens\n- Persist data with AsyncStorage",
    instructions: ["Basic React (components, props, state)", "A phone with the Expo Go app, or an emulator"],
    sections: [
      {
        sectionName: "Getting Started",
        lectures: [
          L("React Native and Expo", "How React Native renders native UI.", 9,
            "React Native lets you write components in JavaScript that render real native views, not a web page in a wrapper. A `<View>` becomes a UIView on iOS and an android.view.View on Android.\n\nExpo is a toolkit on top of React Native that removes most native setup. Create a project with `npx create-expo-app my-app`, run `npx expo start`, and scan the QR code with the Expo Go app to see changes instantly on your phone.\n\nThere is no HTML or CSS: use `View` instead of div, `Text` for all text (text can't sit directly inside a View), `Image` for images and `Pressable` for touchable elements."),
          L("Styling with Flexbox", "Layouts that work on every screen size.", 11,
            "Styles are JavaScript objects, usually created with `StyleSheet.create`. Property names are camelCase, like `backgroundColor`, and sizes are unitless density-independent pixels.\n\nEvery View is a flex container. Unlike the web, the default `flexDirection` is `column`. `justifyContent` aligns children along the main axis and `alignItems` along the cross axis.\n\nUse `flex: 1` to make a view fill the remaining space. Wrap screens in `SafeAreaView` so content isn't hidden behind notches and status bars."),
        ],
      },
      {
        sectionName: "Navigation & Data",
        lectures: [
          L("Navigating between screens", "Stack and tab navigation.", 12,
            "React Navigation is the standard library for moving between screens. A stack navigator pushes screens on top of each other, with a back button; a tab navigator shows a bottom tab bar.\n\nNavigate with `navigation.navigate('Details', { id: 42 })` and read parameters in the target screen with `route.params.id`.\n\nKeep screen components small: fetch data in the screen, and pass it down to presentational components."),
          L("Saving data on the device", "Lists and AsyncStorage.", 12,
            "Render long lists with `FlatList`, not `map` inside a ScrollView. FlatList only renders items currently on screen, which keeps scrolling smooth. Give it `data`, `renderItem` and `keyExtractor`.\n\nAsyncStorage stores small key-value data on the device: `await AsyncStorage.setItem('todos', JSON.stringify(todos))` and `JSON.parse(await AsyncStorage.getItem('todos'))`. It only stores strings, so serialise objects with JSON.\n\nDon't store secrets like tokens in AsyncStorage on its own; use Expo SecureStore for sensitive values."),
        ],
      },
    ],
  },
  {
    category: "Business",
    courseName: "Startup Fundamentals: From Idea to First Customers",
    price: 0,
    level: "Beginner",
    thumbnail: img("photo-1460925895917-afdab827c52f"),
    tag: ["Startups", "Entrepreneurship", "Marketing", "Product"],
    courseDescription:
      "A practical playbook for turning an idea into a business people pay for. You'll validate the problem, define a minimum viable product, find your first customers and measure what matters.",
    whatYouWillLearn:
      "- Validate a problem before building\n- Run useful customer interviews\n- Scope a minimum viable product\n- Find and win your first customers\n- Track the metrics that matter early on",
    instructions: ["No prior business experience needed"],
    sections: [
      {
        sectionName: "Validate the Problem",
        lectures: [
          L("Start with the problem, not the idea", "Why most startups build something nobody wants.", 9,
            "The most common reason startups fail is building something nobody needs. Before building, write down who has the problem, how often it happens, and what they currently do about it.\n\nA strong problem is frequent, painful and already costing people time or money. If people aren't actively trying to solve it today, they're unlikely to pay you to solve it.\n\nState your riskiest assumption explicitly, e.g. 'small clinics will pay to automate appointment reminders', and design the cheapest test that could prove it wrong."),
          L("Customer interviews that work", "Asking about the past, not opinions.", 11,
            "Ask about specific past behaviour, not hypothetical opinions. 'Tell me about the last time you scheduled appointments' gives facts; 'Would you use an app for this?' gives polite lies.\n\nAvoid pitching during interviews. Listen for how they solve the problem now, what it costs, and what they've already tried.\n\nA good signal is commitment: time, a pilot, a pre-order or an introduction to their boss. Compliments are not validation."),
        ],
      },
      {
        sectionName: "Launch & Grow",
        lectures: [
          L("Scoping the MVP", "The smallest product that tests your assumption.", 10,
            "A minimum viable product (MVP) is the smallest thing you can build to learn whether customers will use and pay for your solution. It's an experiment, not a smaller version of your final product.\n\nList every feature, then cut until only what's needed to test the riskiest assumption remains. Manual work behind the scenes (a 'concierge MVP') is fine early on.\n\nSet a success criterion before launching, such as '10 of 30 trial users book a second appointment within two weeks'."),
          L("First customers and key metrics", "Do things that don't scale, and measure retention.", 12,
            "Your first customers usually come from direct, personal outreach: your network, communities where your users gather, and cold messages that are specific to the person.\n\nEarly on, retention matters more than sign-ups. If people don't come back, more traffic only fills a leaky bucket. Track the share of users who are still active after one, two and four weeks.\n\nUnit economics tell you if growth is healthy: customer acquisition cost (CAC) should be well below customer lifetime value (LTV); a common rule of thumb is an LTV of at least three times CAC."),
        ],
      },
    ],
  },
  {
    category: "Design",
    courseName: "UI/UX Design Foundations with Figma",
    price: 799,
    level: "Beginner",
    thumbnail: img("photo-1561070791-2526d30994b5"),
    tag: ["UI Design", "UX", "Figma", "Prototyping"],
    courseDescription:
      "Learn to design interfaces that are clear, usable and good-looking. You'll apply core visual design principles, build layouts and components in Figma, and test prototypes with real users.",
    whatYouWillLearn:
      "- Apply hierarchy, spacing and contrast\n- Choose readable type and accessible colours\n- Build layouts with Auto Layout\n- Create reusable components and variants\n- Prototype and run a usability test",
    instructions: ["A free Figma account", "No design experience required"],
    sections: [
      {
        sectionName: "Visual Design Principles",
        lectures: [
          L("Hierarchy, spacing and alignment", "Guiding the eye to what matters.", 10,
            "Visual hierarchy tells users what to look at first. Create it with size, weight, colour and position: the most important element should be the most prominent.\n\nUse a consistent spacing scale, such as multiples of 4 or 8 pixels. Put related items closer together than unrelated ones (the principle of proximity).\n\nAlign elements to a shared edge or grid. Even small misalignments make an interface feel unpolished."),
          L("Typography and accessible colour", "Readable text and sufficient contrast.", 11,
            "Use one or two typefaces at most. A body size of 16px is a good default for the web, with a line height around 1.5.\n\nText must have enough contrast against its background. WCAG requires a contrast ratio of at least 4.5:1 for normal text and 3:1 for large text.\n\nDon't rely on colour alone to convey meaning: pair an error colour with an icon or message, since some users can't distinguish red from green."),
        ],
      },
      {
        sectionName: "Designing in Figma",
        lectures: [
          L("Auto Layout and components", "Responsive frames and reusable UI.", 13,
            "Auto Layout makes a frame arrange its children in a row or column with fixed gaps and padding, so buttons grow with their label and lists reflow when items are added.\n\nA component is a reusable design element. Edit the main component and every instance updates. Variants group related states, like a button's default, hover and disabled versions, into one component with properties.\n\nBuild a small library of colours, text styles and core components first; it keeps every screen consistent."),
          L("Prototyping and usability testing", "Testing designs before they're built.", 12,
            "Figma prototypes link frames together with interactions like 'on click, navigate to'. This lets people click through a flow before any code is written.\n\nIn a usability test, give participants a realistic task ('book a table for two on Friday') and watch what they do without helping them. Ask them to think aloud.\n\nTesting with about five users typically uncovers most of the major usability problems in a flow. Fix them, then test again."),
        ],
      },
    ],
  },
]

async function main() {
  const idx = process.argv.indexOf("--instructor")
  const email = idx > -1 ? String(process.argv[idx + 1] || "").toLowerCase() : ""
  if (!email) {
    console.error("Usage: node scripts/seed-category-courses.js --instructor you@example.com")
    process.exit(1)
  }

  try {
    await mongoose.connect(process.env.MONGODB_URL)
  } catch {
    dns.setServers(["8.8.8.8", "1.1.1.1"])
    await mongoose.connect(process.env.MONGODB_URL)
  }

  const instructor = await User.findOne({ email, accountType: "Instructor" })
  if (!instructor) {
    console.error(`No instructor account found for ${email}`)
    process.exit(1)
  }

  for (const spec of COURSES) {
    const category = await Category.findOne({ name: spec.category })
    if (!category) {
      console.log(`- Skipped "${spec.courseName}": category "${spec.category}" not found`)
      continue
    }
    if (await Course.exists({ courseName: spec.courseName })) {
      console.log(`- Skipped "${spec.courseName}": already exists`)
      continue
    }

    const sectionIds = []
    for (const s of spec.sections) {
      const subs = await SubSection.insertMany(
        s.lectures.map((l) => ({
          title: l.title,
          description: l.description,
          notes: l.notes,
          videoUrl: VIDEO,
          timeDuration: String(l.duration),
        }))
      )
      const section = await Section.create({ sectionName: s.sectionName, subSection: subs.map((x) => x._id) })
      sectionIds.push(section._id)
    }

    const course = await Course.create({
      courseName: spec.courseName,
      courseDescription: spec.courseDescription,
      whatYouWillLearn: spec.whatYouWillLearn,
      instructor: instructor._id,
      price: spec.price,
      level: spec.level,
      thumbnail: spec.thumbnail,
      tag: spec.tag,
      instructions: spec.instructions,
      category: category._id,
      courseContent: sectionIds,
      status: "Published",
    })
    await User.findByIdAndUpdate(instructor._id, { $addToSet: { courses: course._id } })
    await Category.findByIdAndUpdate(category._id, { $addToSet: { courses: course._id } })
    console.log(`✓ ${spec.category.padEnd(16)} ${spec.courseName} (${spec.price ? `₹${spec.price}` : "Free"})`)
  }

  await mongoose.disconnect()
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
