import { useState } from "react"

export default function DataTableEditor({ content, onChange }) {
  // Parse existing data or start fresh
  const parseData = () => {
    try {
      const parsed = JSON.parse(content || "[]")
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    } catch {}
    // Default: 3 columns x 4 rows for raw data
    return [
      ["Trial", "IV (units)", "DV (units)", "Uncertainty"],
      ["1", "", "", ""],
      ["2", "", "", ""],
      ["3", "", "", ""],
      ["4", "", "", ""],
    ]
  }

  const [data, setData] = useState(parseData)
  const [rows, setRows] = useState(data.length)
  const [cols, setCols] = useState(data[0]?.length || 4)

  function updateCell(row, col, value) {
    const newData = data.map(r => [...r])
    if (!newData[row]) newData[row] = Array(cols).fill("")
    newData[row][col] = value
    setData(newData)
    onChange(JSON.stringify(newData))
  }

  function addRow() {
    const newData = [...data, Array(cols).fill("")]
    setData(newData)
    setRows(newData.length)
    onChange(JSON.stringify(newData))
  }

  function removeRow(idx) {
    if (rows <= 2) return
    const newData = data.filter((_, i) => i !== idx)
    setData(newData)
    setRows(newData.length)
    onChange(JSON.stringify(newData))
  }

  function addCol() {
    const newData = data.map(r => [...r, ""])
    setData(newData)
    setCols(cols + 1)
    onChange(JSON.stringify(newData))
  }

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto border border-zinc-700 rounded-lg">
        <table className="w-full text-xs">
          <tbody>
            {data.map((row, ri) => (
              <tr key={ri} className={ri === 0 ? "bg-zinc-800/50 font-medium text-zinc-300" : "border-t border-zinc-800"}>
                {row.map((cell, ci) => (
                  <td key={ci} className="p-1">
                    <input
                      type="text"
                      value={cell}
                      onChange={e => updateCell(ri, ci, e.target.value)}
                      className={"w-full px-2 py-1.5 bg-transparent border border-transparent hover:border-zinc-600 focus:border-blue-500 rounded outline-none text-zinc-200 placeholder-zinc-600 " + (ri === 0 ? "text-zinc-300" : "")}
                      placeholder={ri === 0 ? "Header" : ""}
                    />
                  </td>
                ))}
                {rows > 2 && (
                  <td className="w-6 p-1">
                    <button onClick={() => removeRow(ri)} className="text-zinc-600 hover:text-red-400 text-[10px] px-1 cursor-pointer">✕</button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex gap-2">
        <button onClick={addRow} className="px-3 py-1 bg-zinc-800 border border-zinc-700 rounded text-[10px] text-zinc-400 hover:bg-zinc-700 cursor-pointer transition-colors">
          + Row
        </button>
        <button onClick={addCol} className="px-3 py-1 bg-zinc-800 border border-zinc-700 rounded text-[10px] text-zinc-400 hover:bg-zinc-700 cursor-pointer transition-colors">
          + Column
        </button>
        <span className="text-[10px] text-zinc-600 ml-auto self-center">{rows - 1} data rows</span>
      </div>
    </div>
  )
}
