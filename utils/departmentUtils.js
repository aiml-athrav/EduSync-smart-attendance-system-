const DEPARTMENT_GROUPS = [
  [
    'aiml',
    'ai/ml',
    'ai & ml',
    'ai and ml',
    'ai',
    'artificial intelligence',
    'artificial intelligence and machine learning',
    'artificial intelligence & machine learning',
    'ai & ds',
    'aids'
  ],
  [
    'cs',
    'cse',
    'computer science',
    'computer science and engineering',
    'computer science & engineering',
    'computer engineering'
  ],
  [
    'it',
    'information technology'
  ],
  [
    'ece',
    'electronics',
    'electronics and communication',
    'electronics & communication',
    'electronics and communication engineering'
  ],
  [
    'ee',
    'eee',
    'electrical',
    'electrical engineering',
    'electrical and electronics engineering'
  ],
  [
    'me',
    'mech',
    'mechanical',
    'mechanical engineering'
  ],
  [
    'ce',
    'civil',
    'civil engineering'
  ]
];

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeDeptKey(dept) {
  return String(dept || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

/**
 * Returns all known aliases for a department (including the input itself).
 * @param {string} dept
 * @returns {string[]}
 */
function getDepartmentAliases(dept) {
  const key = normalizeDeptKey(dept);
  if (!key) return [];
  const group = DEPARTMENT_GROUPS.find(g => g.includes(key));
  return group ? group : [key];
}

/**
 * Returns case-insensitive, whitespace-trimmed RegExp matchers for all aliases of a department.
 * @param {string} dept
 * @returns {RegExp[]}
 */
function getDepartmentRegexes(dept) {
  const aliases = getDepartmentAliases(dept);
  return aliases.map(alias => new RegExp(`^\\s*${escapeRegex(alias)}\\s*$`, 'i'));
}

/**
 * Returns a Mongoose query object matching any equivalent department alias.
 * @param {string} dept
 * @returns {Object}
 */
function buildDepartmentQuery(dept) {
  const regexes = getDepartmentRegexes(dept);
  if (regexes.length === 0) return {};
  return { department: { $in: regexes } };
}

/**
 * Checks whether two department names refer to the same canonical department.
 * @param {string} deptA
 * @param {string} deptB
 * @returns {boolean}
 */
function departmentsMatch(deptA, deptB) {
  const keyA = normalizeDeptKey(deptA);
  const keyB = normalizeDeptKey(deptB);
  if (!keyA || !keyB) return false;
  if (keyA === keyB) return true;
  return getDepartmentAliases(keyA).includes(keyB);
}

module.exports = {
  getDepartmentAliases,
  getDepartmentRegexes,
  buildDepartmentQuery,
  departmentsMatch
};
